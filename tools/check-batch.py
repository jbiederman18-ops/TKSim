"""Run the selected TKSim checks and print one completion summary."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import tempfile
from threading import Lock


ROOT = Path(__file__).resolve().parents[1]
PYTHON_CHECKS = {
    "boot": ("check-boot.py",),
    "tutorial": ("check-tutorial.py",),
    "camp": ("check-camp.py",),
    "same": ("check-same.py", "{baseline}"),
    "screens": ("check-screens.py", "{baseline}"),
    "balance": ("balance-sweep.py", "--compare", "{baseline}"),
    "choices": ("check-choices.py",),
    "pitches": ("check-choices.py", "--pitches"),
    "agents": ("check-choices.py", "--agents"),
    "visitors": ("check-choices.py", "--visitors"),
    "mandates": ("check-mandates.py",),
    "trait-chase": ("trait-chase.py",),
    "trait-worth": ("trait-worth.py",),
    "star-push": ("star-push.py",),
    "deal-odds": ("deal-odds.py",),
    "arcs": ("arc-sweep.py",),
    "arcs-aged": ("arc-sweep.py",),
    "draft": ("draft-sweep.py",),
}
LEAGUE_CHECKS = {
    "league": ("league", {}),
    "league-audit": ("audit", {"GMS": "4"}),
    "league-redraft": ("redraft", {"GMS": "4"}),
    "league-midseason": ("midseason", {"GMS": "4"}),
    "league-faoffer": ("faoffer", {}),
    "league-traitgoals": ("traitgoals", {}),
    "league-disturb": ("disturb", {}),
    "league-reload": ("reload", {}),
    "league-draft": ("draft", {"DRAFT": "manual"}),
    "league-draft-desktop": ("draft", {"DRAFT": "manual", "DESK": "1", "GMS": "4"}),
    "league-profile": ("profile", {"DRAFT": "manual"}),
    "league-opening": ("opening", {"DRAFT": "manual", "TUTON": "1", "ALERTS": "1"}),
    "league-opening-all-stars": (
        "opening", {"DRAFT": "manual", "TUTON": "1", "ALERTS": "1", "AS": "1", "DESK": "1", "GMS": "4"}
    ),
}
COMPARE_CHECKS = {"same", "screens", "balance"}
COMPARE_LOCK = Lock()  # An older build can trigger a fetch into the shared shallow clone.


def command(name, baseline):
    if name in LEAGUE_CHECKS:
        scenario, settings = LEAGUE_CHECKS[name]
        clear = ("SCEN", "ROOT", "GMS", "DRAFT", "DESK", "TUTON", "ALERTS", "AS", "SKIP", "PHONE", "WEEKS")
        overrides = dict.fromkeys(clear)
        overrides.update(SCEN=f"./{scenario}.cjs", **settings)
        return ["node", "tools/league/league-sim.cjs"], overrides

    script, *args = PYTHON_CHECKS[name]
    overrides = {}
    if name in {"arcs", "arcs-aged"}:
        overrides = {"ONLY": None, "AGED": "1" if name == "arcs-aged" else None}
    if name == "screens":
        overrides = {"ONLY": None, "VW": None}
    return [sys.executable, "-u", f"tools/{script}", *(arg.format(baseline=baseline) for arg in args)], overrides


def log_tail(path, limit):
    with path.open("rb") as file:
        size = file.seek(0, os.SEEK_END)
        file.seek(max(0, size - limit))
        return file.read().decode("utf-8", errors="replace"), size > limit


def run_check(name, baseline, log_dir):
    argv, overrides = command(name, baseline)
    env = os.environ.copy()
    for key, value in overrides.items():
        if value is None:
            env.pop(key, None)
        else:
            env[key] = value

    path = log_dir / f"{name}.log"
    lock = COMPARE_LOCK if name in COMPARE_CHECKS else nullcontext()
    with lock, path.open("wb") as log:
        try:
            code = subprocess.run(argv, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT).returncode
        except OSError as error:
            log.write(f"{error}\n".encode())
            code = 127

    tail, truncated = log_tail(path, 4500)
    # The draft script reports browser errors in its table without setting an exit status.
    draft_errors = False
    if name == "draft":
        with path.open(encoding="utf-8", errors="replace") as log:
            draft_errors = any(re.fullmatch(r"errors: [1-9]\d*\s*", line) for line in log)
    failed = code != 0 or draft_errors
    lines = [line for line in tail.splitlines() if line.strip()]
    if name in {"balance", "draft"}:
        verdict = "FAIL" if failed else "REVIEW TABLE"
        if truncated:
            tail = "[Earlier output in full log]\n" + tail.split("\n", 1)[-1]
        detail = tail.strip()
    else:
        verdict = "FAIL" if failed else "PASS"
        detail = "\n".join(lines[-5:])[-340:] if failed else (lines[-1][-160:] if lines else "")
        if name == "mandates" and "flagged" in detail:
            detail += "\nSee the log for any UNCERTAIN or untested mandates."
    heading = f"{name}: {verdict} (exit {code})"
    if draft_errors:
        heading += " — errors reported in draft results"
    return failed, f"{heading}\n{detail}".rstrip()


def main():
    names = (*PYTHON_CHECKS, *LEAGUE_CHECKS)
    parser = argparse.ArgumentParser(description=__doc__, epilog="Checks: " + ", ".join(names))
    parser.add_argument("checks", nargs="*", metavar="check")
    parser.add_argument("--baseline", metavar="COMMIT", help="older build for same, screens and balance")
    parser.add_argument("--only", action="store_true", help="skip the automatic boot check for a focused rerun")
    parser.add_argument("--plan", action="store_true", help="list commands without running them")
    args = parser.parse_args()

    unknown = set(args.checks) - set(names)
    if unknown:
        parser.error("unknown check(s): " + ", ".join(sorted(unknown)))
    selected = list(dict.fromkeys(args.checks if args.only else ["boot", *args.checks]))
    if not selected:
        parser.error("--only requires at least one check")
    if COMPARE_CHECKS.intersection(selected) and not args.baseline:
        parser.error("same, screens and balance require --baseline COMMIT")
    if args.baseline and args.baseline.startswith("-"):
        parser.error("--baseline must be a Git revision")

    if args.plan:
        for name in selected:
            argv, overrides = command(name, args.baseline)
            settings = " ".join(shlex.quote(f"{key}={value}") for key, value in overrides.items() if value is not None)
            print(f"{name}: " + " ".join(filter(None, (settings, shlex.join(argv)))))
        return 0

    log_dir = Path(tempfile.mkdtemp(prefix="tksim-checks-"))
    with ThreadPoolExecutor(max_workers=2) as pool:
        # Start checks together, then collect the results in the requested order.
        futures = [pool.submit(run_check, name, args.baseline, log_dir) for name in selected]
        results = [future.result() for future in futures]
    failed = sum(did_fail for did_fail, _ in results)
    summary = "\n\n".join([
        f"TKSim checks finished. {len(results)} run, {failed} failed.\nLogs: {log_dir}",
        *(report for _, report in results),
    ])
    (log_dir / "summary.txt").write_text(summary + "\n", encoding="utf-8")
    print(summary)
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())

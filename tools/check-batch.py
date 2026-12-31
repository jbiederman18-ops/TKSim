"""Run the selected TKSim checks and print one completion summary."""

import argparse
import ast
import json
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import tempfile
import time
from threading import Lock
from check_plan import changed_paths, changed_symbols, recommend, stamp_only, symbol_recommendations


ROOT = Path(__file__).resolve().parents[1]
PYTHON_CHECKS = {
    "boot": ("check-boot.py",),
    "boot-static": ("check-boot.py", "--static"),
    "boot-phone": ("check-boot.py", "--stage", "phone"),
    "boot-desktop": ("check-boot.py", "--stage", "desktop"),
    "boot-all-stars": ("check-boot.py", "--stage", "all-stars"),
    "boot-sbs": ("check-boot.py", "--stage", "sbs"),
    "tooling": ("test-check-tools.py",),
    "tutorial": ("check-tutorial.py",),
    "camp": ("check-camp.py",),
    "photos": ("check-photos.py",),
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


def command(name, baseline, cache_baseline=False):
    if name in LEAGUE_CHECKS:
        scenario, settings = LEAGUE_CHECKS[name]
        clear = ("SCEN", "ROOT", "GMS", "DRAFT", "DESK", "TUTON", "ALERTS", "AS", "SKIP", "PHONE", "WEEKS")
        overrides = dict.fromkeys(clear)
        overrides.update(SCEN=f"./{scenario}.cjs", **settings)
        return ["node", "tools/league/league-sim.cjs"], overrides

    script, *args = PYTHON_CHECKS[name]
    if name == "same" and cache_baseline:
        args.append("--cache-baseline")
    overrides = {}
    if name in {"arcs", "arcs-aged"}:
        overrides = {"ONLY": None, "AGED": "1" if name == "arcs-aged" else None}
    if name == "screens":
        overrides = {"ONLY": None, "VW": None}
    return [sys.executable, "-u", f"tools/{script}", *(arg.format(baseline=baseline) for arg in args)], overrides


def summarize(name, code, lines):
    lines = [line.rstrip() for line in lines if line.strip()]
    draft_errors = name == "draft" and any(re.fullmatch(r"errors: [1-9]\d*\s*", line) for line in lines)
    failed = code != 0 or draft_errors
    warnings = []
    uncovered = None
    inventory = None
    if name in {"arcs", "arcs-aged"}:
        for line in lines:
            if line.startswith("arc inventory:"):
                try:
                    values = ast.literal_eval(line.split(":", 1)[1].strip())
                    if isinstance(values, list) and values and all(isinstance(x, str) for x in values):
                        inventory = sorted(set(values))
                except (SyntaxError, ValueError):
                    pass
            if line.startswith("never tested:"):
                try:
                    uncovered = ast.literal_eval(line.split(":", 1)[1].strip())
                    if not isinstance(uncovered, list) or not all(isinstance(x, str) for x in uncovered):
                        uncovered = None
                except (SyntaxError, ValueError):
                    uncovered = None
        if (uncovered is None or inventory is None or not set(uncovered) <= set(inventory)) and not failed:
            failed = True
            warnings.append("Missing or invalid arc coverage report.")
        elif uncovered:
            warnings.append("Not tested in this run: " + ", ".join(uncovered))
    if name == "mandates":
        warnings.extend(l.strip() for l in lines if "UNCERTAIN" in l or "never offered, so not tested:" in l)
    if name == "visitors":
        warnings.extend(l.strip() for l in lines if l.startswith("never came"))
    if name == "trait-chase":
        warnings.extend(l.strip() for l in lines if l.strip().startswith("note:"))
    if name == "balance":
        # Keep the full comparison in the log. A significant change is not
        # automatically bad, and a non-significant change is not proof of equivalence.
        # The whole table is ~40 short lines and has to be read, so print it here
        # rather than send the reader to the log.
        rows, stars, table = [], 0, False
        for line in lines:
            if re.match(r"^(EASY|NORMAL|HARD) \(", line):
                table = True
            if table and (re.match(r"^(EASY|NORMAL|HARD) \(", line) or "±" in line):
                rows.append(line)
                stars += len(re.findall(r"\d\*", line))
            if "games that never finished" in line or "incomplete simulation samples:" in line:
                warnings.append(line)
        detail = "\n".join([*rows, f"{stars} changes marked * (bigger than luck); no * is not proof of equivalence."])
        if failed:
            detail += "\n" + "\n".join(lines[-10:])
    elif name == "draft":
        detail = "\n".join(lines[-15:])
    else:
        detail = "\n".join(lines[-5:])[-800:] if failed else (lines[-1] if lines else "")
        if failed:
            important = [l.strip() for l in lines if re.search(r"Error:| not found|^\s*✗|^\s*!!", l)]
            if important:
                detail = "\n".join(l[:300] for l in important[:4]) + "\n" + detail
    verdict = "FAIL" if failed else "REVIEW TABLE" if name in {"balance", "draft"} else "PASS WITH NOTES" if warnings else "PASS"
    if verdict.startswith("PASS"):
        detail = detail.strip()[:200]
    return {"name": name, "exit": code, "failed": failed, "verdict": verdict,
            "warnings": warnings, "detail": detail, "uncovered": uncovered, "inventory": inventory}


def combined_arc_coverage(results):
    by_name = {r["name"]: r for r in results}
    if not {"arcs", "arcs-aged"} <= by_name.keys():
        return None
    fresh, aged = (by_name[n] for n in ("arcs", "arcs-aged"))
    if any(r["failed"] or r["uncovered"] is None for r in (fresh, aged)):
        return {"failed": True, "detail": "Incomplete: a required arc sweep failed or did not report coverage."}
    if fresh["inventory"] != aged["inventory"]:
        return {"failed": True, "detail": "Arc inventory differs between runs."}
    missing = sorted(set(fresh["uncovered"]) & set(aged["uncovered"]))
    return {"failed": bool(missing), "detail": "Untested in both: " + ", ".join(missing) if missing
            else "Every listed arc tested across fresh and aged runs."}


def run_check(name, baseline, log_dir, cache_baseline=False):
    argv, overrides = command(name, baseline, cache_baseline)
    env = os.environ.copy()
    for key, value in overrides.items():
        if value is None:
            env.pop(key, None)
        else:
            env[key] = value

    started = time.monotonic()
    path = log_dir / f"{name}.log"
    lock = COMPARE_LOCK if name in COMPARE_CHECKS else nullcontext()
    with lock, path.open("wb") as log:
        try:
            code = subprocess.run(argv, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT).returncode
        except OSError as error:
            log.write(f"{error}\n".encode())
            code = 127

    with path.open(encoding="utf-8", errors="replace") as log:
        result = summarize(name, code, log.read().splitlines())
    result["seconds"] = round(time.monotonic() - started)
    return result


def main():
    names = (*PYTHON_CHECKS, *LEAGUE_CHECKS)
    parser = argparse.ArgumentParser(description=__doc__, epilog="Checks: " + ", ".join(names))
    parser.add_argument("checks", nargs="*", metavar="check")
    parser.add_argument("--baseline", metavar="COMMIT", help="older build for same, screens and balance")
    parser.add_argument("--only", action="store_true", help="skip the automatic boot check for a focused rerun")
    parser.add_argument("--cache-baseline", action="store_true", help="opt-in seeded same-game baseline cache for iteration only")
    parser.add_argument("--auto", action="store_true", help="recommend checks from changed files (requires --intent)")
    parser.add_argument("--intent", choices=("visual", "gameplay", "refactor"), help="nature of runtime changes")
    parser.add_argument("--reviewed", action="store_true", help="confirm the recommendation and affected systems were reviewed")
    parser.add_argument("--plan", action="store_true", help="list commands without running them")
    args = parser.parse_args()

    unknown = set(args.checks) - set(names)
    if unknown:
        parser.error("unknown check(s): " + ", ".join(sorted(unknown)))
    if args.baseline and args.baseline.startswith("-"):
        parser.error("--baseline must be a Git revision")
    if args.auto:
        if args.only or not args.intent:
            parser.error("--auto requires --intent and cannot be combined with --only")
        paths = changed_paths(args.baseline)
        stamped = [p for p in paths if p == 'index.html' and stamp_only(p, args.baseline)]
        proposed, notes = recommend(paths, args.intent, stamped)
        symbols = symbol_recommendations(changed_symbols(args.baseline))
        if symbols:
            print("Shared-symbol candidates: " + ", ".join(symbols))
            proposed = sorted(set(proposed) | set(symbols))
        print("Changed files: " + ", ".join(paths))
        print("Confirm all applicable rows in docs/checks.md; add any checks missing from the recommendation.")
        for note in notes:
            print("Review: " + note)
        selected = list(dict.fromkeys([*proposed, *args.checks]))
        if not args.plan and not args.reviewed:
            parser.error("inspect the plan and affected systems, then use --reviewed with any extra checks")
    else:
        selected = list(dict.fromkeys(args.checks if args.only else ["boot", *args.checks]))
    if not selected:
        if args.auto and not paths:
            parser.error("no changed files; select checks manually")
        if args.auto:
            print("Documentation-only selection: no runtime checks required.")
            return 0
        parser.error("--only requires at least one check")
    if COMPARE_CHECKS.intersection(selected) and not args.baseline:
        parser.error("same, screens and balance require --baseline COMMIT")

    if args.plan:
        for name in selected:
            argv, overrides = command(name, args.baseline, args.cache_baseline)
            settings = " ".join(shlex.quote(f"{key}={value}") for key, value in overrides.items() if value is not None)
            print(f"{name}: " + " ".join(filter(None, (settings, shlex.join(argv)))))
        return 0

    log_dir = Path(tempfile.mkdtemp(prefix="tksim-checks-"))
    with ThreadPoolExecutor(max_workers=2) as pool:
        # Start checks together, then collect the results in the requested order.
        futures = [pool.submit(run_check, name, args.baseline, log_dir, args.cache_baseline) for name in selected]
        results = [future.result() for future in futures]
    coverage = combined_arc_coverage(results)
    failed = sum(r["failed"] for r in results) + bool(coverage and coverage["failed"])
    # A pass is one line; anything to read gets its own block.
    reports = [f'{r["name"]}: {r["verdict"]} ({r["seconds"]}s' + ('): ' if r["verdict"].startswith("PASS") else f', exit {r["exit"]})\n') + r["detail"]+
               ("\n" + "\n".join(r["warnings"]) if r["warnings"] else "") for r in results]
    if coverage:
        reports.append("Combined arc coverage: " + coverage["detail"])
    summary = "\n".join([
        f"TKSim checks finished. {len(results)} run, {failed} failed checks/coverage assertions.\nLogs: {log_dir}",
        *reports,
    ])
    (log_dir / "summary.json").write_text(json.dumps({"checks": results, "arc_coverage": coverage}, indent=2), encoding="utf-8")
    (log_dir / "summary.txt").write_text(summary + "\n", encoding="utf-8")
    print(summary)
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())

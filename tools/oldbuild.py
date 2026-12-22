"""An older commit's files, for the checks that compare two builds (check-same.py, check-screens.py, balance-sweep.py)."""
import os, subprocess, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def checkout(commit):
    """The commit's files in a new temporary folder (the caller deletes it)."""
    have = lambda: not subprocess.run(['git', '-C', ROOT, 'cat-file', '-e', commit + '^{commit}'], capture_output=True).returncode
    if not have():
        # a shallow clone (Claude's sessions start with one) doesn't have older commits: fetch enough history
        subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth=400', 'origin', 'main'], check=True)
        if not have(): raise SystemExit(f'{commit} is not in the last 400 commits on main')
    d = tempfile.mkdtemp(prefix='tksim-old-')
    tar = subprocess.run(['git', '-C', ROOT, 'archive', commit], check=True, capture_output=True).stdout
    subprocess.run(['tar', '-x', '-C', d], input=tar, check=True)
    return d

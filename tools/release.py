#!/usr/bin/env python3
"""Release the committed work: merge main, take the next version number, boot check, push to main.

    python3 tools/release.py

Commit the work first, WITHOUT bumping the version. Write vNEXT wherever the number belongs (README,
docs, comments); the commit message needs no number. The release commit reuses the message of the
last work commit unless -m or -F gives another. The number is only taken here, after merging main, so
sessions working at the same time don't fight over it. If main moves during the boot check, the
release commit is dropped and the whole thing runs again on the new main.

It stops, with nothing pushed, on a real merge conflict or a failed boot check. Two new README
entries at the same spot aren't a real conflict: both are kept, ours first.
"""
import argparse
import os
from pathlib import Path
import re
import subprocess
import sys

APP = re.compile(r"(APP_VERSION='v)(\d+)(')")
SW = re.compile(r"(const VERSION = 'aegm-v)(\d+)(')")
# these explain vNEXT, so theirs stays
KEEP_NEXT = re.compile(r'^(CLAUDE\.md|AGENTS\.md|docs/checks\.md|tools/.*)$')
CONFLICT = re.compile(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', re.S)
TRIES = 4


def git(*args, ok=False):
    p = subprocess.run(['git', *args], capture_output=True, encoding='utf8')
    if p.returncode and not ok:
        sys.exit(f"git {' '.join(args)} failed:\n{p.stdout}{p.stderr}")
    return p if ok else p.stdout.strip()


def join_additions(text):
    """Keep both sides where each only added lines; None if any conflict changed existing lines."""
    if any(m.group(2) for m in CONFLICT.finditer(text)):
        return None
    out = CONFLICT.sub(lambda m: m.group(1) + m.group(3), text)
    return None if re.search(r'^(<<<<<<<|>>>>>>>) ', out, re.M) else out


def merge_main():
    if git('merge-base', '--is-ancestor', 'origin/main', 'HEAD', ok=True).returncode == 0:
        return
    base = git('merge-base', 'origin/main', 'HEAD')
    ours, theirs = (set(git('diff', '--name-only', base, r).split('\n')) for r in ('HEAD', 'origin/main'))
    p = git('-c', 'merge.conflictStyle=diff3', 'merge', '--no-edit', 'origin/main', ok=True)
    if p.returncode:
        files = git('diff', '--name-only', '--diff-filter=U').split('\n')
        readme = Path('README.md')
        joined = join_additions(readme.read_text(encoding='utf8')) if files == ['README.md'] else None
        if joined is None:
            sys.exit(f"Merging main stopped:\n{p.stdout}{p.stderr}\nNothing was pushed. Resolve it, commit the merge, "
                     'rerun the checks it affects, then run this again.')
        readme.write_text(joined, encoding='utf8')
        git('add', 'README.md')
        git('commit', '-q', '--no-edit')
    both = sorted((ours & theirs) - {'README.md', 'sw.js', ''})
    print('Merged main.' + (f" Both sides changed: {', '.join(both)}" if both else ''))


def number(message):
    """Write the next version number and commit it. Returns the number."""
    n = int(APP.search(git('show', 'origin/main:index.html')).group(2)) + 1
    for name, pat in (('index.html', APP), ('sw.js', SW)):
        path = Path(name)
        text, hits = pat.subn(rf'\g<1>{n}\g<3>', path.read_text(encoding='utf8'))
        if hits != 1:
            sys.exit(f'Expected one version number in {name}, found {hits}.')
        path.write_text(text, encoding='utf8')
    for name in git('-c', 'core.quotePath=false', 'diff', '--name-only', '--diff-filter=d', 'origin/main').split('\n'):
        if KEEP_NEXT.match(name):
            continue
        data = Path(name).read_bytes()
        if b'vNEXT' in data:
            Path(name).write_bytes(data.replace(b'vNEXT', b'v%d' % n))
    git('commit', '-qam', f'v{n}: ' + re.sub(r'^v(\d+|NEXT):\s*', '', message).replace('vNEXT', f'v{n}'))
    return n


def boot():
    env = dict(os.environ)
    if Path('/opt/pw-browsers/chromium').exists():
        env.setdefault('CHROME_PATH', '/opt/pw-browsers/chromium')
    return subprocess.run([sys.executable, 'tools/check-boot.py'], env=env).returncode == 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('-m', action='append', help='message paragraph, without a version number')
    ap.add_argument('-F', help='file holding the message')
    a = ap.parse_args()
    message = Path(a.F).read_text(encoding='utf8').strip() if a.F else '\n\n'.join(a.m or []).strip()
    os.chdir(git('rev-parse', '--show-toplevel'))
    dirty = git('status', '--porcelain')
    if dirty:
        sys.exit(f'Commit the work first (ignore or remove stray files):\n{dirty}')
    for _ in range(TRIES):
        git('fetch', '-q', 'origin', 'main')
        if git('rev-parse', 'HEAD') == git('rev-parse', 'origin/main'):
            sys.exit('Nothing to release: this is already main.')
        message = message or git('log', '-1', '--no-merges', '--format=%B', 'origin/main..HEAD')
        merge_main()
        before = git('rev-parse', 'HEAD')
        n = number(message)
        if not boot():
            git('reset', '-q', '--hard', before)
            sys.exit('The boot check failed. Nothing was pushed, and the version number was taken back out.')
        p = git('push', 'origin', 'HEAD:main', ok=True)
        if p.returncode == 0:
            print(f'v{n} is on main ({git("rev-parse", "--short", "HEAD")}).')
            return
        git('reset', '-q', '--hard', before)
        if not re.search(r'fetch first|non-fast-forward|cannot lock ref', p.stderr):
            sys.exit(f'The push failed, and the version number was taken back out:\n{p.stderr}')
        print('Main moved during the check. Going again on the new main.')
    sys.exit(f'Main moved {TRIES} times in a row. Nothing was pushed; run this again.')


if __name__ == '__main__':
    main()

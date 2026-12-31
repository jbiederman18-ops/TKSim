"""Opt-in cache of clean, seeded same-game baseline digests. Never cache current runs."""
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import tempfile


def digest_file(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def cache_key(root, commit, browser, settings):
    # Hash exact inputs (including inherited environment without exposing its values).
    # External system services are not hermetic: this is opt-in, for local iteration only.
    root = Path(root)
    exe = os.environ.get('CHROME_PATH') or browser.executable_path
    exe = Path(shutil.which(exe) or exe).resolve()
    version = subprocess.check_output([str(exe), '--version'], stderr=subprocess.STDOUT, timeout=15).decode()
    # distro Chromium may be a launcher; hash its actual executable too when present.
    binaries = [exe]
    distro = Path('/usr/lib/chromium/chromium')
    if distro.is_file() and distro != exe:
        binaries.append(distro)
    keys = {
        'commit': commit, 'settings': settings, 'platform': platform.platform(),
        'python': sys.version, 'playwright': importlib.metadata.version('playwright'),
        'browser': version, 'binaries': [(str(p), digest_file(p)) for p in binaries],
        'environment': sorted(os.environ.items()),
        'tools': {p: digest_file(root / 'tools' / p) for p in
                  ('check-same.py', 'baseline_cache.py', 'balance-sim.js', 'oldbuild.py', 'browser.py')},
    }
    return hashlib.sha256(json.dumps(keys, sort_keys=True).encode()).hexdigest()


def load(cache_dir, key):
    try:
        data = json.loads((Path(cache_dir) / (key + '.json')).read_text())
        value = data['digest']
        if data['key'] == key and isinstance(value, str) and len(value) == 32 and all(c in '0123456789abcdef' for c in value):
            return value
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def save(cache_dir, key, digest):
    folder = Path(cache_dir)
    folder.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=folder)
    try:
        with os.fdopen(fd, 'w') as f:
            json.dump({'key': key, 'digest': digest}, f)
        os.replace(tmp, folder / (key + '.json'))
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

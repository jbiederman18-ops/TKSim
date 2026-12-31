"""How every check starts its browser: Playwright's Chromium (or CHROME_PATH), cut off from the internet.

The game signs in to the live Firebase project and downloads the shared photo pack as soon as a page opens, so a sweep of 120
games made 120 anonymous accounts there. No check needs any of that: only the check's own local server can be reached."""
import os

ARGS = ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']


def options():
    """for chromium.launch(**options())"""
    exe = os.environ.get('CHROME_PATH')
    return {'args': ARGS, **({'executable_path': exe} if exe else {})}

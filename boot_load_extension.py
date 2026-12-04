#!/usr/bin/env python3
"""Boot loader for Dev Cookie Manager (debug install).

Runs at user logon (Windows Task Scheduler / Startup folder). Builds the
extension, then loads it as a temporary/debug extension:
  - Firefox: web-ext run (preferred) or firefox -start-debugger-server + hint
  - Chrome: chrome --load-extension

Idempotent: avoids launching duplicate browser instances with the same
extension profile by keeping a small pid/lock file in build/.boot-loader/.
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
STATE_DIR = BUILD / ".boot-loader"
STATE_FILE = STATE_DIR / "state.json"
LOG_FILE = STATE_DIR / "boot-loader.log"


def log(msg: str) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    line = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {msg}\n"
    try:
        with LOG_FILE.open("a", encoding="utf-8") as f:
            f.write(line)
    except Exception:
        pass
    print(line, end="")


def run_build() -> bool:
    cmd = [sys.executable, str(ROOT / "install.py"), "-b"]
    log(f"build: {' '.join(cmd)}")
    r = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if r.stdout:
        for l in r.stdout.rstrip().splitlines():
            log(f"  {l}")
    if r.returncode != 0:
        if r.stderr:
            for l in r.stderr.rstrip().splitlines():
                log(f"  ERR: {l}")
        log(f"build failed rc={r.returncode}")
        return False
    return True


def load_state() -> dict:
    if STATE_FILE.exists():
        try:
            return json.loads(STATE_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_state(state: dict) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")


def pid_alive(pid: int) -> bool:
    if not pid or pid <= 0:
        return False
    try:
        if platform.system() == "Windows":
            r = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV"],
                               capture_output=True, text=True)
            return f'"{pid}"' in r.stdout
        os.kill(pid, 0)
        return True
    except Exception:
        return False


def find_exe(candidates: list[str]) -> str | None:
    for c in candidates:
        c = os.path.expandvars(c)
        if os.path.isfile(c):
            return c
    return shutil.which(candidates[-1]) if candidates else None


def find_firefox() -> str | None:
    sysname = platform.system()
    if sysname == "Windows":
        cands = [r"%PROGRAMFILES%\Mozilla Firefox\firefox.exe",
                 r"%PROGRAMFILES(X86)%\Mozilla Firefox\firefox.exe"]
    elif sysname == "Darwin":
        cands = ["/Applications/Firefox.app/Contents/MacOS/firefox"]
    else:
        cands = ["/usr/bin/firefox", "/usr/bin/firefox-esr", "firefox"]
    return find_exe(cands)


def find_chrome() -> str | None:
    sysname = platform.system()
    if sysname == "Windows":
        cands = [r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe",
                 r"%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe",
                 r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"]
    elif sysname == "Darwin":
        cands = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    else:
        cands = ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
                 "/usr/bin/chromium-browser", "/usr/bin/chromium", "google-chrome"]
    return find_exe(cands)


def find_webext() -> str | None:
    cmd = "web-ext.cmd" if platform.system() == "Windows" else "web-ext"
    found = shutil.which(cmd) or shutil.which("web-ext")
    if not found:
        return None
    try:
        r = subprocess.run([found, "--version"], capture_output=True, timeout=8)
        return found if r.returncode == 0 else None
    except Exception:
        return None


def launch_firefox(ext_path: Path, state: dict) -> None:
    key = "firefox_pid"
    if pid_alive(state.get(key, 0)):
        log(f"firefox: already running pid={state[key]}")
        return
    manifest = ext_path / "manifest.json"
    if not manifest.exists():
        log(f"firefox: missing {manifest}, skip")
        return

    webext = find_webext()
    if webext:
        # web-ext run opens a dev instance with the temp add-on loaded.
        log(f"firefox: web-ext run {ext_path}")
        p = subprocess.Popen([webext, "run", "--source-dir", str(ext_path)],
                             cwd=str(ext_path))
        state[key] = p.pid
        state["firefox_mode"] = "web-ext"
        return

    ff = find_firefox()
    if not ff:
        log(f"firefox: not found; load manually about:debugging -> {manifest}")
        return
    # Fallback: launch firefox with -profile pointing to a dedicated dev profile
    # so we don't pollute the user's main profile. User must still click
    # "Load Temporary Add-on" in about:debugging for unsigned temp load,
    # OR use firefox -start-debugger-server 6000 for remote install.
    profile = STATE_DIR / "ff-dev-profile"
    profile.mkdir(parents=True, exist_ok=True)
    # Enable unsigned temp extensions in dev profile
    user_js = profile / "user.js"
    user_js.write_text(
        'user_pref("devtools.debugger.remote-enabled", true);\n'
        'user_pref("devtools.chrome.enabled", true);\n'
        'user_pref("xpinstall.signatures.required", false);\n'
        'user_pref("extensions.autoDisableScopes", 0);\n',
        encoding="utf-8"
    )
    log(f"firefox: launching {ff} with dev profile (manual temp-load required)")
    p = subprocess.Popen([ff, "-profile", str(profile), "-no-remote",
                          "about:debugging#/runtime/this-firefox"])
    state[key] = p.pid
    state["firefox_mode"] = "manual-profile"


def launch_chrome(ext_path: Path, state: dict) -> None:
    key = "chrome_pid"
    if pid_alive(state.get(key, 0)):
        log(f"chrome: already running pid={state[key]}")
        return
    if not ext_path.exists():
        log(f"chrome: missing {ext_path}, skip")
        return
    ch = find_chrome()
    if not ch:
        log(f"chrome: not found; load manually chrome://extensions -> {ext_path}")
        return
    # Dedicated user-data-dir so --load-extension is isolated and repeatable.
    udd = STATE_DIR / "chrome-dev-profile"
    udd.mkdir(parents=True, exist_ok=True)
    log(f"chrome: launching with --load-extension={ext_path}")
    p = subprocess.Popen([
        ch,
        f"--user-data-dir={udd}",
        f"--load-extension={ext_path}",
        "--no-first-run",
        "--no-default-browser-check",
    ])
    state[key] = p.pid
    state["chrome_mode"] = "load-extension"


def register_windows_startup(script_path: Path, targets: list[str]) -> None:
    # Creates a .cmd in the user's Startup folder (no admin needed).
    startup = Path(os.environ.get("APPDATA", "")) / \
        "Microsoft/Windows/Start Menu/Programs/Startup"
    startup.mkdir(parents=True, exist_ok=True)
    cmd_file = startup / "dev-cookie-manager-boot.cmd"
    py = sys.executable
    args = " ".join(targets)
    content = (
        "@echo off\r\n"
        f'"{py}" "{script_path}" --run {args}\r\n'
    )
    cmd_file.write_text(content, encoding="utf-8")
    log(f"startup registered: {cmd_file}")


def unregister_windows_startup() -> None:
    startup = Path(os.environ.get("APPDATA", "")) / \
        "Microsoft/Windows/Start Menu/Programs/Startup"
    cmd_file = startup / "dev-cookie-manager-boot.cmd"
    if cmd_file.exists():
        cmd_file.unlink()
        log(f"startup removed: {cmd_file}")
    else:
        log("startup not present")


def main() -> int:
    ap = argparse.ArgumentParser(description="Boot-load Dev Cookie Manager as debug extension")
    ap.add_argument("--run", action="store_true", help="build + launch (used by startup entry)")
    ap.add_argument("--register", action="store_true", help="register to run at user logon (Windows)")
    ap.add_argument("--unregister", action="store_true", help="remove logon registration")
    ap.add_argument("--firefox", "-ff", action="store_true")
    ap.add_argument("--chrome", "-cr", action="store_true")
    ap.add_argument("--no-build", action="store_true", help="skip build step")
    args = ap.parse_args()

    targets = []
    if args.firefox: targets.append("-ff")
    if args.chrome: targets.append("-cr")
    if not targets:
        targets = ["-ff", "-cr"]  # default: both

    if args.unregister:
        if platform.system() == "Windows":
            unregister_windows_startup()
        else:
            log("unregister: only Windows Startup-folder implemented; use cron/systemd manually")
        return 0

    if args.register:
        if platform.system() == "Windows":
            register_windows_startup(Path(__file__).resolve(), targets)
        else:
            log("register: only Windows implemented; add cron @reboot or systemd user service manually")
        return 0

    if not args.run:
        ap.print_help()
        return 0

    STATE_DIR.mkdir(parents=True, exist_ok=True)
    log("=== boot-loader run ===")

    if not args.no_build:
        if not run_build():
            return 1

    state = load_state()
    if "-ff" in targets:
        launch_firefox(BUILD / "firefox", state)
    if "-cr" in targets:
        launch_chrome(BUILD / "chrome", state)
    save_state(state)
    log("done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

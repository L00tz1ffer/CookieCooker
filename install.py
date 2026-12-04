#!/usr/bin/env python3
"""Dev Cookie Manager — build & install script.

Builds the Firefox and Chrome extensions from shared/ plus the
browser-specific manifest, patches browser.* to chrome.* for Chrome,
and validates CSS braces and JSON syntax.
"""
import argparse
import os
import platform
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(ROOT, "build")
SHARED = os.path.join(ROOT, "shared")


def clean():
    if os.path.exists(BUILD):
        shutil.rmtree(BUILD)
    os.makedirs(BUILD, exist_ok=True)


def copy_tree(src, dst):
    os.makedirs(dst, exist_ok=True)
    for entry in os.scandir(src):
        s = entry.path
        d = os.path.join(dst, entry.name)
        if entry.is_dir(follow_symlinks=False):
            copy_tree(s, d)
        else:
            shutil.copy2(s, d)


def patch_browser_to_chrome(filepath):
    with open(filepath, "r", encoding="utf8") as f:
        content = f.read()
    content = re.sub(r"\bbrowser\b", "chrome", content)
    with open(filepath, "w", encoding="utf8") as f:
        f.write(content)


def check_css(out):
    ok = True
    for dirpath, _, filenames in os.walk(out):
        for fn in filenames:
            if not fn.endswith(".css"):
                continue
            path = os.path.join(dirpath, fn)
            with open(path, "r", encoding="utf8") as f:
                content = f.read()
            if content.count("{") != content.count("}"):
                print(f"  [css-check] ERROR: unbalanced braces in {path}")
                ok = False
    return ok


def check_json(out):
    import json as jsonlib
    ok = True
    for dirpath, _, filenames in os.walk(out):
        for fn in filenames:
            if not fn.endswith(".json"):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, "r", encoding="utf8") as f:
                    jsonlib.load(f)
            except Exception as e:
                print(f"  [json-check] ERROR in {path}: {e}")
                ok = False
    return ok


# Create distributable zip archives from the built folders.
# Firefox/Chrome stores and manual installs often expect a zip.
def zip_artifacts():
    for target in ("firefox", "chrome"):
        folder = os.path.join(BUILD, target)
        if not os.path.isdir(folder):
            continue
        base = os.path.join(BUILD, target)
        archive = shutil.make_archive(base, "zip", folder)
        print(f"  [zip] {os.path.relpath(archive, ROOT)}")


def build():
    clean()
    overall_ok = True
    for target in ("firefox", "chrome"):
        out = os.path.join(BUILD, target)
        print(f"  [{target}] copying shared...")
        copy_tree(SHARED, out)
        print(f"  [{target}] copying manifest...")
        shutil.copy2(
            os.path.join(ROOT, target, "manifest.json"),
            os.path.join(out, "manifest.json"),
        )
        if target == "chrome":
            print(f"  [{target}] patching browser -> chrome...")
            for dirpath, _, filenames in os.walk(out):
                for fn in filenames:
                    if fn.endswith(".js"):
                        patch_browser_to_chrome(os.path.join(dirpath, fn))
        if not check_css(out):
            overall_ok = False
        if not check_json(out):
            overall_ok = False
    if overall_ok:
        zip_artifacts()
        print("  Build complete.\n")
    else:
        print("  Build finished WITH ERRORS!\n")


def find_chrome():
    system = platform.system()
    if system == "Windows":
        candidates = [
            os.path.expandvars(r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        ]
    elif system == "Darwin":
        candidates = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    else:
        candidates = ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
                       "/usr/bin/chromium-browser", "/usr/bin/chromium"]
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None


def find_firefox():
    system = platform.system()
    if system == "Windows":
        candidates = [
            os.path.expandvars(r"%PROGRAMFILES%\Mozilla Firefox\firefox.exe"),
            os.path.expandvars(r"%PROGRAMFILES(X86)%\Mozilla Firefox\firefox.exe"),
        ]
    elif system == "Darwin":
        candidates = ["/Applications/Firefox.app/Contents/MacOS/firefox"]
    else:
        candidates = ["/usr/bin/firefox", "/usr/bin/firefox-esr"]
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None


def find_webext():
    system = platform.system()
    cmd = "web-ext.cmd" if system == "Windows" else "web-ext"
    try:
        result = subprocess.run([cmd, "--version"], capture_output=True, timeout=5)
        if result.returncode == 0:
            return cmd
    except (FileNotFoundError, subprocess.TimeoutExpired):
        pass
    return None


def install_chrome():
    ext_path = os.path.join(BUILD, "chrome")
    chrome = find_chrome()
    if not chrome:
        print("  [chrome] Chrome/Chromium not found.")
        print(f"  [chrome] Load manually: chrome://extensions -> Load unpacked -> {ext_path}")
        return
    print("  [chrome] Starting Chrome with extension...")
    subprocess.Popen([chrome, f"--load-extension={ext_path}"])
    print(f"  [chrome] Done: {ext_path}")


def install_firefox():
    ext_path = os.path.join(BUILD, "firefox")
    manifest = os.path.join(ext_path, "manifest.json")

    webext = find_webext()
    if webext:
        print("  [firefox] Starting with web-ext...")
        subprocess.Popen(
            [webext, "run", "-s", ext_path],
            cwd=ext_path
        )
        print("  [firefox] Done.")
        return

    firefox = find_firefox()
    if not firefox:
        print("  [firefox] Firefox not found.")
        print(f"  [firefox] Load manually: about:debugging -> Load Temporary Add-on -> {manifest}")
        return

    print("  [firefox] Starting Firefox...")
    subprocess.Popen([firefox, "about:debugging#/runtime/this-firefox"])
    print()
    print("  === Load into Firefox manually ===")
    print("  1. Click 'Load Temporary Add-on...'")
    print(f"  2. Select: {manifest}")
    print()


def main():
    parser = argparse.ArgumentParser(description="Dev Cookie Manager - Build & Install")
    parser.add_argument("-cr", "--chrome", action="store_true", help="Install in Chrome")
    parser.add_argument("-ff", "--firefox", action="store_true", help="Install in Firefox")
    parser.add_argument("-b", "--build-only", action="store_true", help="Build only")
    args = parser.parse_args()

    if not args.chrome and not args.firefox and not args.build_only:
        parser.print_help()
        sys.exit(1)

    print("Building...")
    build()

    if args.build_only:
        return

    if args.chrome:
        print("Installing to Chrome...")
        install_chrome()

    if args.firefox:
        print("Installing to Firefox...")
        install_firefox()


if __name__ == "__main__":
    main()

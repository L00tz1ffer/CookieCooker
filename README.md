<div align="center">

# Dev Cookie Manager

**A browser extension for cookie management in development environments.**

[![Firefox](https://img.shields.io/badge/Firefox-MV3-FF7139?logo=firefox&logoColor=white)](https://www.mozilla.org/firefox/)
[![Chrome](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)](https://www.google.com/chrome/)
[![License](https://img.shields.io/badge/License-MIT-green)](#license)

</div>

---

## Features

| Feature | Description |
|---------|-------------|
| Cookie CRUD | Create, edit and delete cookies with access to all properties |
| Manager tab | Full-page view: domains → subdomains → cookies, including “All” levels |
| Containers | Firefox Multi-Account Containers: header picker, customizable color & icon |
| JSON import/export | Export single cookies or sets (clipboard + dialog fallback) and import them |
| Design system | Dark/light, accent and edit color **per theme**, automatic contrast |
| Language | German / English / System, switchable globally without reload |
| Scaling | Font size 10–50px, modals grow along |
| Search | Live filtering by name, value and domain |
| Bulk actions | Delete all (filtered) cookies of a selection at once |
| No native dialogs | All confirmations as custom blur modals (`CMModal`) |
| URL privacy | Strips tracking parameters (`utm_*`, `fbclid`, `gclid`, …) from all URLs opened by the extension; configurable extra params |

---

## Screenshots

<details>
<summary><strong>Widget (popup)</strong></summary>

```
┌───────────────────────────────────────────────┐
│ Cookie Manager [Banking]        [🌙] [⚙]     │
├───────────────────────────────────────────────┤
│ Load cookies                                  │
│ [example.com                      ] [Load]    │
│ [ ] Include subdomains                        │
├───────────────────────────────────────────────┤
│ Cookies (3)  [________filter_________]        │
│ session_id    S H      [Edit] [JSON] [Del]    │
│ tracker       HO       [Edit] [JSON] [Del]    │
│ token         S        [Edit] [JSON] [Del]    │
│           Delete 3 cookie(s)                  │
├───────────────────────────────────────────────┤
│ [Export all as JSON]  [Import JSON]           │
├───────────────────────────────────────────────┤
│ Create new cookie                             │
│ [ Manage all domains ]                        │
└───────────────────────────────────────────────┘
```

The popup opens at 2/3 of the browser window size (browser cap approx. 800×600).

</details>

<details>
<summary><strong>Manager tab</strong></summary>

```
┌──────────────────────────────────────────────────────────────┐
│ Cookie Manager  [● Work ▾] [Refresh] [🌙] [⚙]               │
├──────────────┬──────────────┬────────────────────────────────┤
│ Domains (12) │ Subdom. (8)  │ Cookies (47)                   │
│ [_________]  │ [_________]  │ [________________]             │
├──────────────┼──────────────┼────────────────────────────────┤
│ ▶ All    47  │ ▶ All    47  │ session_id  S H  [Edit] [Del] │
│   google  12 │   www     8  │ tracker     HO   [Edit] [Del] │
│   github   5 │   api     3  │ token       S    [Edit] [Del] │
│   ...        │   ...        │ Delete 47 cookie(s)            │
│              │              │ [New cookie]                   │
└──────────────┴──────────────┴────────────────────────────────┘
```

Clicking the color dot opens **Customize container**: one of the 8 native
colors or any free custom color, one of the 12 native icons or a custom
symbol (e.g. 🚀). Native choices apply across Firefox; custom values act
as a display override inside this extension only.

</details>

<details>
<summary><strong>Settings</strong></summary>

- **Font size**: slider 10–50px, live, persistent
- **Theme**: dark / light (header toggle + select)
- **Language**: system / German / English, applies instantly to popup + manager
- **Accent color** and **edit color**: separate per theme, color picker with
  live preview and reset to theme default. Text on colored surfaces is
  contrast-computed automatically.
- **Privacy & URLs**: remove tracking parameters from every URL the extension opens.
  Default ON. Built-in denylist (`utm_*`, `fbclid`, `gclid`, `dclid`, `gbraid`,
  `wbraid`, `msclkid`, `twclid`, `igshid`, `mc_cid`, `mc_eid`, `yclid`, `_hsenc`,
  `_hsmi`, `vero_id`, `oly_*`, `ref`, `ref_src`) plus user-defined extra params.

</details>

---

## Installation

### Requirements

- Python 3.x
- Firefox or Chrome

### Firefox

```bash
python install.py -ff
```

Then in Firefox:

1. Open `about:debugging`
2. Select **This Firefox**
3. Remove the old version if present (**Remove**)
4. Click **Load Temporary Add-on...**
5. Select `build/firefox/manifest.json`

### Chrome

```bash
python install.py -cr
```

Then in Chrome:

1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `build/chrome` folder

> Note: Chrome has no container API – the container picker hides itself
> there automatically, everything else works the same.

### Build only

```bash
python install.py -b
```

The build copies `shared/`, adds the browser manifest, patches all
`browser.*` calls to `chrome.*` for Chrome, and validates CSS braces as
well as JSON syntax. It also emits `build/firefox.zip` and `build/chrome.zip`.

---

## Debug boot loader (optional)

`boot_load_extension.py` builds and loads the extension as a debug install:

```bash
# run now (build + launch)
python boot_load_extension.py --run -ff -cr

# register at Windows user logon (no admin)
python boot_load_extension.py --register -ff -cr
python boot_load_extension.py --unregister
```

- **Chrome**: launched with `--load-extension` and a dedicated `--user-data-dir`.
- **Firefox**: prefers `web-ext run` (real temporary add-on load). Without `web-ext`,
  it falls back to a dedicated dev profile and opens `about:debugging`.
- State/logs: `build/.boot-loader/`.

---

## Releases (GitHub Actions)

`.github/workflows/release.yml` builds on tag push (`v*`) or manual dispatch:

```bash
git tag v1.0.1
git push origin v1.0.1
```

The workflow runs `python install.py -b` and attaches `build/firefox.zip` and
`build/chrome.zip` to the GitHub Release.

---

## JSON format

### Single cookie

```json
{
  "name": "session_id",
  "value": "abc123def456",
  "domain": "example.com",
  "path": "/",
  "secure": true,
  "httpOnly": false,
  "sameSite": "lax",
  "expirationDate": 1735689600
}
```

### Cookie set (import/export)

```json
[
  {
    "name": "session_id",
    "value": "abc123",
    "domain": ".example.com",
    "path": "/",
    "secure": true,
    "httpOnly": true,
    "sameSite": "none"
  },
  {
    "name": "preferences",
    "value": "{\"theme\":\"dark\"}",
    "domain": "example.com",
    "path": "/",
    "secure": false,
    "httpOnly": false,
    "sameSite": "lax"
  }
]
```

> **Tip:** ideal for migrating cookies between containers or browsers.

---

## Project structure

```
cookieditor/
├── .github/workflows/
│   └── release.yml          # Tag/manual build → release zips
├── shared/                  # Shared source files
│   ├── popup/
│   │   ├── popup.html       # Widget layout
│   │   ├── popup.css        # Widget styles
│   │   └── popup.js         # Widget logic
│   ├── manage.html          # Manager tab layout
│   ├── manage.css           # Manager tab styles
│   ├── manage.js            # Manager tab logic
│   ├── i18n.js              # msg()/applyI18n() + language override (CMI18n)
│   ├── settings.js          # Theme/font/language/colors/privacy (CMSettings)
│   ├── cookies.js           # Cookie API + container/store (CMCookies)
│   ├── json.js              # Export/import (CMJson)
│   ├── ui.js                # Status, forms, popup sizing (CMUi)
│   ├── modal.js + modal.css # Dialog module: confirm/text/custom (CMModal)
│   ├── containericons.js    # Container icons as line SVGs
│   ├── url.js               # URL sanitize + openTab (CMUrl)
│   └── background.js        # Background script
│   └── _locales/
│       ├── en/messages.json # English strings
│       └── de/messages.json # German strings
├── firefox/
│   └── manifest.json        # Firefox manifest V3
├── chrome/
│   └── manifest.json        # Chrome manifest V3
├── install.py               # Build script (incl. CSS/JSON checks, zips)
├── boot_load_extension.py   # Optional debug boot/logon loader
└── README.md
```

---

## Permissions

| Permission | Purpose |
|------------|---------|
| `cookies` | Read and write cookies |
| `tabs` | Detect current tab URL and container |
| `contextualIdentities` | Firefox containers (Firefox only) |
| `storage` | Declared; settings live in `localStorage` |
| `host_permissions` | Cookie access on all domains |

---

## Development

```bash
# Build for Firefox (+ open)
python install.py -ff

# Build for Chrome (+ open)
python install.py -cr

# Build only (with checks + zips)
python install.py -b
```

After making changes, **reload** the extension in `about:debugging` or
`chrome://extensions`. If stale state persists, remove the temporary
extension once and load it again.

---

## License

[MIT](https://opensource.org/licenses/MIT)

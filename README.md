<div align="center">

# Dev Cookie Manager

**Ein leistungsstarker Browser-Extension fuer Cookie-Management im Entwicklungsumfeld.**

[![Firefox](https://img.shields.io/badge/Firefox-MV3-FF7139?logo=firefox&logoColor=white)](https://www.mozilla.org/de/firefox/)
[![Chrome](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)](https://www.google.com/chrome/)
[![License](https://img.shields.io/badge/License-MIT-green)](#lizenz)

</div>

---

## Features

| Feature | Beschreibung |
|---------|-------------|
| Cookie CRUD | Erstellen, bearbeiten, loeschen mit vollem Zugriff auf alle Eigenschaften |
| Manager-Tab | Full-page Ansicht mit 3-Spalten-Layout: Domains → Subdomains → Cookies |
| Container | Firefox Multi-Account Containers werden automatisch erkannt und unterstuetzt |
| JSON Import/Export | Einzelne Cookies oder komplette Cookie-Saetze exportieren und importieren |
| Theme | Dark und Light Mode mit Persistenz |
| Skalierung | Schriftgroesse von 10px bis 50px einstellbar |
| Suche | Echtzeit-Filterung ueber alle Cookie-Eigenschaften |
| Bulk-Aktionen | Alle Cookies einer Domain auf einmal loeschen |

---

## Screenshots

<details>
<summary><strong>Widget (Popup)</strong></summary>

```
┌─────────────────────────────────────┐
│ Cookie Manager [Banking]  [Light]   │
├─────────────────────────────────────┤
│ Cookies laden                       │
│ [example.com            ] [Laden]   │
│ [ ] Subdomains einbeziehen          │
├─────────────────────────────────────┤
│ Cookies (3)                         │
│ session_id    S H    [Edit][JSON][X]│
│ tracker       HO    [Edit][JSON][X]│
│ token         S     [Edit][JSON][X]│
│       3 Cookie(s) loeschen          │
├─────────────────────────────────────┤
│ [Alle als JSON] [JSON importieren]  │
├─────────────────────────────────────┤
│ Neuen Cookie erstellen              │
│ ...                                 │
└─────────────────────────────────────┘
```

</details>

<details>
<summary><strong>Manager-Tab</strong></summary>

```
┌──────────────┬──────────────┬──────────────────────────┐
│ Domains (12) │ Subdomains(8)│ Cookies (47)             │
│ [__________] │ [__________] │ [_______________]        │
├──────────────┼──────────────┼──────────────────────────┤
│ ▶ Alle   47  │ ▶ Alle   47  │ session_id  S H  [E][X] │
│   google  12 │   .google  8 │ tracker     HO  [E][X] │
│   github   5 │   api     3  │ token       S   [E][X] │
│   ...       │   ...        │ ...                      │
│              │              │ 3 Cookie(s) loeschen     │
│              │              │ [Neuer Cookie]           │
└──────────────┴──────────────┴──────────────────────────┘
```

</details>

---

## Installation

### Voraussetzungen

- Python 3.x
- Firefox oder Chrome

### Firefox

```bash
# Bauen und Installieren
python install.py -ff
```

Dann in Firefox:
1. `about:debugging` oeffnen
2. **This Firefox** auswaehlen
3. **Load Temporary Add-on...** klicken
4. `build/firefox/manifest.json` waehlen

### Chrome

```bash
# Bauen und Installieren
python install.py -cr
```

Dann in Chrome:
1. `chrome://extensions/` oeffnen
2. **Developer mode** aktivieren
3. **Load unpacked** klicken
4. `build/chrome` Ordner waehlen

### Nur Bauen

```bash
python install.py -b
```

---

## JSON Format

### Einzelnes Cookie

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

### Cookie-Satz (Import/Export)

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

> **Tipp:** Ideal zum Migrieren von Cookies zwischen Containern oder Browsern.

---

## Projektstruktur

```
cookieditor/
├── shared/                  # Gemeinsame Quelldateien
│   ├── popup/
│   │   ├── popup.html       # Widget-Layout
│   │   ├── popup.css        # Widget-Styles
│   │   └── popup.js         # Widget-Logik
│   ├── manage.html          # Manager-Tab Layout
│   ├── manage.css           # Manager-Tab Styles
│   ├── manage.js            # Manager-Tab Logik
│   └── background.js        # Background-Script
├── firefox/
│   └── manifest.json        # Firefox Manifest V3
├── chrome/
│   └── manifest.json        # Chrome Manifest V3
├── install.py               # Build-Script
└── README.md
```

---

## Berechtigungen

| Permission | Zweck |
|------------|-------|
| `cookies` | Lesen und Schreiben von Cookies |
| `tabs` | Aktuelle Tab-URL und Container ermitteln |
| `contextualIdentities` | Firefox Container-Unterstuetzung |
| `storage` | Einstellungen speichern (Theme, Schriftgroesse) |
| `host_permissions` | Zugriff auf Cookies aller Domains |

---

## Development

```bash
# Firefox
python install.py -ff

# Chrome
python install.py -cr

# Build-Ordner leeren und neu bauen
rmdir /s /q build
python install.py -b
```

---

## Lizenz

[MIT](https://opensource.org/licenses/MIT)

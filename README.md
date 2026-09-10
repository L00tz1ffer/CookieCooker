<div align="center">

# Dev Cookie Manager

**Browser-Extension fuer Cookie-Management im Entwicklungsumfeld.**

[![Firefox](https://img.shields.io/badge/Firefox-MV3-FF7139?logo=firefox&logoColor=white)](https://www.mozilla.org/de/firefox/)
[![Chrome](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)](https://www.google.com/chrome/)
[![License](https://img.shields.io/badge/License-MIT-green)](#lizenz)

</div>

---

## Features

| Feature | Beschreibung |
|---------|-------------|
| Cookie CRUD | Erstellen, bearbeiten, loeschen mit Zugriff auf alle Eigenschaften |
| Manager-Tab | Full-page Ansicht: Domains → Subdomains → Cookies, inkl. „Alle"-Ebenen |
| Container | Firefox Multi-Account Containers: Auswahl im Header, Farbe & Symbol anpassbar |
| JSON Import/Export | Einzelne Cookies oder Saetze exportieren (Clipboard + Dialog-Fallback) und importieren |
| Design-System | Dark/Light, Akzent- und Edit-Farbe **pro Theme** einstellbar, Auto-Kontrast |
| Sprache | Deutsch / Englisch / System, global umschaltbar ohne Reload |
| Skalierung | Schriftgroesse 10–50px, Modals wachsen mit |
| Suche | Echtzeit-Filter ueber Name, Wert und Domain |
| Bulk-Aktionen | Alle (gefilterten) Cookies einer Auswahl auf einmal loeschen |
| Keine nativen Dialoge | Alle Bestaetigungen als eigene Blur-Modals (`CMModal`) |

---

## Screenshots

<details>
<summary><strong>Widget (Popup)</strong></summary>

```
┌───────────────────────────────────────────────┐
│ Cookie Manager [Banking]        [🌙] [⚙]     │
├───────────────────────────────────────────────┤
│ Cookies laden                                 │
│ [example.com                      ] [Laden]   │
│ [ ] Subdomains einbeziehen                    │
├───────────────────────────────────────────────┤
│ Cookies (3)  [________filtrern________]       │
│ session_id    S H      [Edit] [JSON] [Del]    │
│ tracker       HO       [Edit] [JSON] [Del]    │
│ token         S        [Edit] [JSON] [Del]    │
│           3 Cookie(s) loeschen                │
├───────────────────────────────────────────────┤
│ [Alle als JSON]        [JSON importieren]     │
├───────────────────────────────────────────────┤
│ Neuen Cookie erstellen                        │
│ [ Alle Domains verwalten ]                    │
└───────────────────────────────────────────────┘
```

Das Popup oeffnet sich auf 2/3 der Browserfenster-Groesse (Browser-Limit ca. 800×600).

</details>

<details>
<summary><strong>Manager-Tab</strong></summary>

```
┌──────────────────────────────────────────────────────────────┐
│ Cookie Manager  [● Arbeit ▾] [Aktualisieren] [🌙] [⚙]       │
├──────────────┬──────────────┬────────────────────────────────┤
│ Domains (12) │ Subdom. (8)  │ Cookies (47)                   │
│ [_________]  │ [_________]  │ [________________]             │
├──────────────┼──────────────┼────────────────────────────────┤
│ ▶ Alle   47  │ ▶ Alle   47  │ session_id  S H  [Edit] [Del] │
│   google  12 │   www     8  │ tracker     HO   [Edit] [Del] │
│   github   5 │   api     3  │ token       S    [Edit] [Del] │
│   ...        │   ...        │ 47 Cookie(s) loeschen          │
│              │              │ [Neuer Cookie]                 │
└──────────────┴──────────────┴────────────────────────────────┘
```

Klick auf den Farbpunkt oeffnet **Container anpassen**: eine der 8 nativen
Farben oder eine freie Custom-Farbe, eines der 12 nativen Icons oder ein
eigenes Zeichen (z.B. 🚀). Native Wahlen wirken im ganzen Firefox,
Custom-Werte als Anzeige-Override nur in der Extension.

</details>

<details>
<summary><strong>Einstellungen</strong></summary>

- **Schriftgroesse**: Slider 10–50px, live, persistent
- **Theme**: Dark / Light (Toggle im Header + Select)
- **Sprache**: System / Deutsch / English, wirkt sofort in Popup + Manager
- **Akzentfarbe** und **Edit-Farbe**: je Theme separat, Color-Picker mit
  Live-Vorschau und Reset auf Theme-Default. Text auf Farbflaechen wird
  automatisch kontrastgerechnet (kein unleserliches Lila auf Schwarz mehr).

</details>

---

## Installation

### Voraussetzungen

- Python 3.x
- Firefox oder Chrome

### Firefox

```bash
python install.py -ff
```

Dann in Firefox:

1. `about:debugging` oeffnen
2. **This Firefox** auswaehlen
3. Alte Version ggf. **Remove** klicken
4. **Load Temporary Add-on...** klicken
5. `build/firefox/manifest.json` waehlen

### Chrome

```bash
python install.py -cr
```

Dann in Chrome:

1. `chrome://extensions/` oeffnen
2. **Developer mode** aktivieren
3. **Load unpacked** klicken
4. `build/chrome` Ordner waehlen

> Hinweis: Chrome hat keine Container-API – die Container-Auswahl blendet
> sich dort automatisch aus, alles andere funktioniert gleich.

### Nur Bauen

```bash
python install.py -b
```

Der Build kopiert `shared/`, legt das Browser-Manifest dazu, patcht fuer
Chrome alle `browser.*`-Aufrufe auf `chrome.*` und prueft CSS-Klammern
sowie JSON-Syntax.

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
│   ├── i18n.js              # msg()/applyI18n() + Sprach-Override (CMI18n)
│   ├── settings.js          # Theme/Font/Sprache/Farben (CMSettings)
│   ├── cookies.js           # Cookie-API + Container/Store (CMCookies)
│   ├── json.js              # Export/Import (CMJson)
│   ├── ui.js                # Status, Formulare, Popup-Groesse (CMUi)
│   ├── modal.js + modal.css # Dialog-Modul: Confirm/Text/Custom (CMModal)
│   ├── containericons.js    # Container-Icons als Line-SVGs
│   └── background.js        # Background-Script
│   └── _locales/
│       ├── en/messages.json # Englische Texte
│       └── de/messages.json # Deutsche Texte
├── firefox/
│   └── manifest.json        # Firefox Manifest V3
├── chrome/
│   └── manifest.json        # Chrome Manifest V3
├── install.py               # Build-Script (inkl. CSS-/JSON-Checks)
└── README.md
```

---

## Berechtigungen

| Permission | Zweck |
|------------|-------|
| `cookies` | Lesen und Schreiben von Cookies |
| `tabs` | Aktuelle Tab-URL und Container ermitteln |
| `contextualIdentities` | Firefox Container (nur Firefox) |
| `storage` | Deklariert; Einstellungen liegen in `localStorage` |
| `host_permissions` | Zugriff auf Cookies aller Domains |

---

## Development

```bash
# Firefox bauen (+ oeffnen)
python install.py -ff

# Chrome bauen (+ oeffnen)
python install.py -cr

# Nur bauen (mit Checks)
python install.py -b
```

Nach Aenderungen: Extension in `about:debugging` bzw.
`chrome://extensions` **reloaden**. Bei hartnaeckigen Altlasten die
temporäre Extension einmal entfernen und neu laden.

---

## Lizenz

[MIT](https://opensource.org/licenses/MIT)

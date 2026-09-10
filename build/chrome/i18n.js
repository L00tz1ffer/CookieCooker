// i18n module (popup + manager).
//
// Two lookup layers:
//   1. CMI18n override dict — used when the user picks a fixed language
//      ("de"/"en") in the settings. "system" (default) skips this layer
//      and uses the chrome UI language via chrome.i18n.
//   2. chrome.i18n.getMessage() — native lookup in _locales/*.
//
// A fixed language is loaded straight from _locales/{lang}/messages.json
// via fetch(), so switching languages works globally (popup + manager)
// without reloading the extension.

function extApi() {
    if (typeof globalThis.chrome !== "undefined") return globalThis.chrome;
    return globalThis.chrome;
}

const CMI18n = {
    _dict: {},
    _lang: "system",

    // Load the override dictionary for `lang` ("system" clears it).
    // Also keeps the <html lang> attribute in sync for screen readers.
    async load(lang) {
        this._lang = lang || "system";
        this._dict = {};
        if (this._lang === "system") {
            this._applyHtmlLang(this._detectSystemLang());
            return;
        }
        try {
            const url = extApi().runtime.getURL("_locales/" + this._lang + "/messages.json");
            const res = await fetch(url);
            if (!res.ok) return;
            const json = await res.json();
            if (json && typeof json === "object") this._dict = json;
        } catch (e) {
            this._dict = {};
        }
        this._applyHtmlLang(this._lang);
    },

    _detectSystemLang() {
        try {
            const ui = extApi().i18n.getUILanguage() || "en";
            return ui.slice(0, 2).toLowerCase();
        } catch (e) {
            return "en";
        }
    },

    _applyHtmlLang(lang) {
        try {
            document.documentElement.lang = lang || "en";
        } catch (e) {}
    },

    get(key) {
        const entry = this._dict[key];
        if (entry && typeof entry.message === "string") return entry.message;
        return null;
    }
};

// Translate `key`, substituting array values into placeholders.
// messages.json uses {name} placeholders (no $1 support needed):
//   msg("deleteAllCount", ["5"]) turns "{count} ..." into "5 ...".
// Falls back to the key itself if nothing is found.
function msg(key, substitutions) {
    let text = CMI18n.get(key);
    if (text == null) {
        try {
            text = extApi().i18n.getMessage(key, substitutions) || key;
        } catch (e) {
            text = key;
        }
    }
    if (substitutions && substitutions.length && typeof text === "string") {
        const names = ["count", "domain", "error"];
        substitutions.forEach((val, i) => {
            text = text.split("$" + (i + 1)).join(String(val));
            if (names[i]) text = text.split("{" + names[i] + "}").join(String(val));
        });
    }
    return text;
}

// Apply translations to static markup:
//   data-i18n             -> element text
//   data-i18n-placeholder -> input placeholder
//   data-i18n-title       -> title attribute
function applyI18n(root) {
    root = root || document;
    root.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = msg(el.getAttribute("data-i18n"));
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = msg(el.getAttribute("data-i18n-placeholder"));
    });
    root.querySelectorAll("[data-i18n-title]").forEach(el => {
        el.title = msg(el.getAttribute("data-i18n-title"));
    });
}

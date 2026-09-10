function extApi() {
    if (typeof globalThis.chrome !== "undefined") return globalThis.chrome;
    return globalThis.chrome;
}

// Optionale Sprach-Ueberschreibung ("de"/"en") aus den Settings.
// "system" (Default) nutzt die Browser-Sprache via chrome.i18n.
// Bei fester Sprache werden die _locales/*.json direkt geladen,
// damit die Wahl global (Popup + Manager) und ohne Reload wirkt.
const CMI18n = {
    _dict: {},
    _lang: "system",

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

function msg(key, substitutions) {
    let text = CMI18n.get(key);
    if (text == null) {
        try {
            text = extApi().i18n.getMessage(key, substitutions) || key;
        } catch (e) {
            text = key;
        }
    }
    // messages.json nutzt {name}-Platzhalter (kein $1-Support noetig):
    // msg("deleteAllCount", ["5"]) -> "{count} ..." wird zu "5 ..."
    if (substitutions && substitutions.length && typeof text === "string") {
        const names = ["count", "domain", "error"];
        substitutions.forEach((val, i) => {
            text = text.split("$" + (i + 1)).join(String(val));
            if (names[i]) text = text.split("{" + names[i] + "}").join(String(val));
        });
    }
    return text;
}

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

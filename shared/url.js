/**
 * CMUrl — centralized URL hygiene and safe tab opening.
 *
 * The extension must never leak tracking parameters (utm_*, fbclid, gclid,
 * etc.) when opening browser tabs on behalf of the user. All tab creation
 * goes through CMUrl.openTab / CMUrl.sanitize.
 */
const CMUrl = {
    // Default tracking params stripped when enabled. Keep this list small and
    // well-known; users can extend it via settings.
    DEFAULT_TRACKING_PARAMS: [
        "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
        "fbclid", "gclid", "dclid", "gbraid", "wbraid",
        "msclkid", "twclid", "igshid", "mc_cid", "mc_eid",
        "yclid", "_hsenc", "_hsmi", "vero_id", "oly_anon_id", "oly_enc_id",
        "ref", "ref_src"
    ],

    _storageKeyEnabled: "cm-sanitize-urls",
    _storageKeyParams: "cm-sanitize-params",

    isEnabled() {
        // Default ON — privacy-safe by default.
        const v = localStorage.getItem(this._storageKeyEnabled);
        return v === null ? true : v === "1";
    },

    setEnabled(on) {
        localStorage.setItem(this._storageKeyEnabled, on ? "1" : "0");
    },

    getExtraParams() {
        try {
            const raw = localStorage.getItem(this._storageKeyParams);
            if (!raw) return [];
            const arr = JSON.parse(raw);
            return Array.isArray(arr) ? arr.filter(x => typeof x === "string" && x.trim()) : [];
        } catch { return []; }
    },

    // Save user-defined extra params (comma/newline separated in UI).
    setExtraParamsFromText(text) {
        const parts = String(text || "")
            .split(/[\s,;]+/)
            .map(s => s.trim().toLower())
            .filter(Boolean);
        const uniq = [...new Set(parts)];
        localStorage.setItem(this._storageKeyParams, JSON.stringify(uniq));
        return uniq;
    },

    extraParamsText() {
        return this.getExtraParams().join(", ");
    },

    // Returns the effective denylist (defaults + user extras), lowercased.
    activeParamList() {
        const base = this.DEFAULT_TRACKING_PARAMS.map(s => s.toLowerCase());
        const extra = this.getExtraParams();
        return [...new Set(base.concat(extra))];
    },

    /**
     * Sanitize a URL string: remove tracking params when enabled.
     * - Only touches http/https. Other schemes returned as-is.
     * - On parse failure, returns original string (never throws).
     */
    sanitize(rawUrl) {
        if (!this.isEnabled()) return rawUrl;
        if (typeof rawUrl !== "string" || !rawUrl) return rawUrl;
        let u;
        try { u = new URL(rawUrl); } catch { return rawUrl; }
        if (u.protocol !== "http:" && u.protocol !== "https:") return rawUrl;

        const deny = new Set(this.activeParamList());
        // Remove exact matches and utm_* prefix catch-all.
        const toDelete = [];
        u.searchParams.forEach((_, key) => {
            const k = key.toLowerCase();
            if (deny.has(k) || k.startsWith("utm_")) toDelete.push(key);
        });
        toDelete.forEach(k => u.searchParams.delete(k));
        return u.toString();
    },

    /**
     * Open a tab through the sanitized path. Single choke point for all
     * browser-opening in the extension. Accepts extra tabs.create props.
     */
    async openTab(url, opts = {}) {
        const clean = this.sanitize(url);
        const api = (typeof browser !== "undefined") ? browser : chrome;
        return api.tabs.create({ ...opts, url: clean });
    }
};

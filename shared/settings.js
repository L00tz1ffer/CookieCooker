// CMSettings — shared settings module (popup + manager).
// Persists theme, font size, language, accent color and edit color in
// localStorage and applies them to CSS variables / the DOM.
const CMSettings = {
    COLOR_DEFAULTS: {
        light: { accent: "#0e7490", edit: "#0969da" },
        dark: { accent: "#2dd4bf", edit: "#58a6ff" }
    },

    getTheme() {
        return localStorage.getItem("cm-theme") || "dark";
    },

    getFontSize() {
        return localStorage.getItem("cm-fontsize") || "13";
    },

    getLang() {
        return localStorage.getItem("cm-lang") || "system";
    },

    setTheme(theme) {
        localStorage.setItem("cm-theme", theme);
    },

    setFontSize(size) {
        localStorage.setItem("cm-fontsize", size);
    },

    setLang(lang) {
        localStorage.setItem("cm-lang", lang);
    },

    // Colors are stored PER theme (cm-accent-light / cm-accent-dark, ...),
    // so bright and dark can be customized independently.
    _colorKey(kind) {
        return "cm-" + kind + "-" + CMSettings.currentTheme();
    },

    getStoredColor(kind) {
        return localStorage.getItem(CMSettings._colorKey(kind)) || null;
    },

    currentTheme() {
        return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    },

    defaultColor(kind) {
        return CMSettings.COLOR_DEFAULTS[CMSettings.currentTheme()][kind];
    },

    effectiveColor(kind) {
        return CMSettings.getStoredColor(kind) || CMSettings.defaultColor(kind);
    },

    _luminance(hex) {
        let h = String(hex).replace("#", "");
        if (h.length === 3) h = h.split("").map(c => c + c).join("");
        const num = parseInt(h, 16);
        if (isNaN(num)) return 1;
        const ch = v => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * ch((num >> 16) & 255) + 0.7152 * ch((num >> 8) & 255) + 0.0722 * ch(num & 255);
    },

    // Pick a readable text color for colored surfaces (contrast).
    _contrastText(hex) {
        return CMSettings._luminance(hex) > 0.4 ? "#0b1413" : "#ffffff";
    },

    _applyColorVars(prefix, hex) {
        document.documentElement.style.setProperty("--" + prefix, hex);
        document.documentElement.style.setProperty("--" + prefix + "-hover", CMSettings._shade(hex, -0.12));
        document.documentElement.style.setProperty("--on-" + prefix, CMSettings._contrastText(hex));
    },

    _clearColorVars(prefix) {
        document.documentElement.style.removeProperty("--" + prefix);
        document.documentElement.style.removeProperty("--" + prefix + "-hover");
        document.documentElement.style.removeProperty("--on-" + prefix);
    },

    applyAccent(hex) {
        if (hex) {
            CMSettings._applyColorVars("accent", hex);
            localStorage.setItem(CMSettings._colorKey("accent"), hex);
        } else {
            CMSettings._clearColorVars("accent");
            localStorage.removeItem(CMSettings._colorKey("accent"));
        }
    },

    applyEditColor(hex) {
        if (hex) {
            CMSettings._applyColorVars("edit", hex);
            localStorage.setItem(CMSettings._colorKey("edit"), hex);
        } else {
            CMSettings._clearColorVars("edit");
            localStorage.removeItem(CMSettings._colorKey("edit"));
        }
    },

    // Apply the stored colors of the CURRENT theme (after a theme switch).
    applyStoredColors() {
        const accent = CMSettings.getStoredColor("accent");
        const edit = CMSettings.getStoredColor("edit");
        if (accent) CMSettings._applyColorVars("accent", accent);
        else CMSettings._clearColorVars("accent");
        if (edit) CMSettings._applyColorVars("edit", edit);
        else CMSettings._clearColorVars("edit");
    },

    _migrateLegacyColors(theme) {
        [["cm-accent", "accent"], ["cm-edit", "edit"]].forEach(([oldKey, kind]) => {
            try {
                const legacy = localStorage.getItem(oldKey);
                if (legacy) {
                    const newKey = "cm-" + kind + "-" + theme;
                    if (!localStorage.getItem(newKey)) localStorage.setItem(newKey, legacy);
                    localStorage.removeItem(oldKey);
                }
            } catch (e) {}
        });
    },

    _shade(hex, amt) {
        let h = String(hex).replace("#", "");
        if (h.length === 3) h = h.split("").map(c => c + c).join("");
        const num = parseInt(h, 16);
        if (isNaN(num)) return hex;
        const t = amt < 0 ? 0 : 255;
        const p = Math.abs(amt);
        const r = Math.round((t - ((num >> 16) & 255)) * p + ((num >> 16) & 255));
        const g = Math.round((t - ((num >> 8) & 255)) * p + ((num >> 8) & 255));
        const b = Math.round((t - (num & 255)) * p + (num & 255));
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    },

    applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        CMSettings.setTheme(theme);
        CMSettings.applyStoredColors();
    },

    // Sync the color pickers + theme badges with the current theme.
    refreshColorUI() {
        const theme = CMSettings.currentTheme();
        const name = msg(theme === "dark" ? "themeDark" : "themeLight");
        [["accentColor", "accent", "accentThemeName"], ["editColor", "edit", "editThemeName"]].forEach(([inputId, kind, badgeId]) => {
            const input = document.getElementById(inputId);
            if (input) input.value = CMSettings.effectiveColor(kind);
            const badge = document.getElementById(badgeId);
            if (badge) badge.textContent = name;
        });
    },

    applyFontSize(size) {
        document.documentElement.style.setProperty("--font-scale", size + "px");
        CMSettings.setFontSize(size);
    },

    load() {
        const theme = CMSettings.getTheme();
        const font = CMSettings.getFontSize();
        const lang = CMSettings.getLang();
        CMSettings._migrateLegacyColors(theme);
        CMSettings.applyTheme(theme);
        CMSettings.applyFontSize(font);
        return { theme, font, lang, accent: CMSettings.effectiveColor("accent"), edit: CMSettings.effectiveColor("edit") };
    },

    updateThemeToggle(buttonEl, theme) {
        buttonEl.textContent = theme === "dark" ? msg("btnLight") : msg("btnDark");
    },

    bindSettingsModal(options) {
        const { settingsBtn, closeSettings, settingsModal, settingsTheme, fontSize, fontSizeVal, themeToggle, settingsLang, onLanguageChange,
            accentColor, accentReset, editColor, editReset } = options;

        settingsBtn.addEventListener("click", () => settingsModal.classList.remove("hidden"));
        closeSettings.addEventListener("click", () => settingsModal.classList.add("hidden"));
        settingsModal.addEventListener("click", e => {
            if (e.target === e.currentTarget) settingsModal.classList.add("hidden");
        });

        settingsTheme.addEventListener("change", e => {
            CMSettings.applyTheme(e.target.value);
            CMSettings.updateThemeToggle(themeToggle, e.target.value);
            CMSettings.refreshColorUI();
        });

        fontSize.addEventListener("input", e => {
            CMSettings.applyFontSize(e.target.value);
            fontSizeVal.textContent = e.target.value + "px";
        });

        if (settingsLang) {
            settingsLang.addEventListener("change", async e => {
                const lang = e.target.value;
                CMSettings.setLang(lang);
                await CMI18n.load(lang);
                applyI18n();
                CMSettings.updateThemeToggle(themeToggle, document.documentElement.getAttribute("data-theme"));
                CMSettings.refreshColorUI();
                if (onLanguageChange) await onLanguageChange();
            });
        }

        if (accentColor) {
            accentColor.addEventListener("input", e => CMSettings.applyAccent(e.target.value));
            if (accentReset) accentReset.addEventListener("click", () => {
                CMSettings.applyAccent(null);
                accentColor.value = CMSettings.defaultColor("accent");
            });
        }

        if (editColor) {
            editColor.addEventListener("input", e => CMSettings.applyEditColor(e.target.value));
            if (editReset) editReset.addEventListener("click", () => {
                CMSettings.applyEditColor(null);
                editColor.value = CMSettings.defaultColor("edit");
            });
        }

        themeToggle.addEventListener("click", () => {
            const current = document.documentElement.getAttribute("data-theme");
            const next = current === "dark" ? "light" : "dark";
            CMSettings.applyTheme(next);
            CMSettings.updateThemeToggle(themeToggle, next);
            settingsTheme.value = next;
            CMSettings.refreshColorUI();
        });

        // --- URL privacy / tracking-stripping ---
        const { sanitizeUrls, trackingParams, resetTrackingParams } = options;
        if (sanitizeUrls) {
            sanitizeUrls.checked = CMUrl.isEnabled();
            sanitizeUrls.addEventListener("change", e => CMUrl.setEnabled(e.target.checked));
        }
        if (trackingParams) {
            trackingParams.value = CMUrl.extraParamsText();
            trackingParams.addEventListener("change", e => {
                CMUrl.setExtraParamsFromText(e.target.value);
                e.target.value = CMUrl.extraParamsText();
            });
        }
        if (resetTrackingParams) {
            resetTrackingParams.addEventListener("click", () => {
                localStorage.removeItem(CMUrl._storageKeyParams);
                if (trackingParams) trackingParams.value = "";
            });
        }
    }
};

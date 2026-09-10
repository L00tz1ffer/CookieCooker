// CMUi — shared UI helpers (popup + manager): status bar, cookie card
// markup, form readers, and popup sizing.
const CMUi = {
    // Escape text for safe HTML interpolation (cookie values are untrusted).
    escapeHtml(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, ch =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    },

    showStatus(msgKey, type, subs) {
        const el = document.getElementById("status");
        el.textContent = msg(msgKey, subs);
        el.className = "status " + type;
        setTimeout(() => { el.className = "status hidden"; }, type === "error" ? 5000 : 3000);
    },

    buildDisplayRow(c) {
        const esc = CMUi.escapeHtml;
        const flags = [];
        if (c.secure) flags.push('<span class="flag">S</span>');
        if (c.httpOnly) flags.push('<span class="flag">H</span>');
        if (c.sameSite && c.sameSite !== "unspecified") flags.push('<span class="flag">' + esc(c.sameSite) + '</span>');
        if (c.hostOnly) flags.push('<span class="flag">HO</span>');

        return '<div class="cookie-header">' +
            '<span class="cookie-name">' + esc(c.name) + '</span>' +
            '<span class="cookie-flags">' + flags.join("") + '</span>' +
            '<div class="cookie-actions">' +
                '<button class="btn small edit btn-edit">' + msg("btnEdit") + '</button>' +
                '<button class="btn small secondary btn-json" title="' + msg("btnJsonCopy") + '">JSON</button>' +
                '<button class="btn small danger btn-delete">' + msg("btnDel") + '</button>' +
            '</div>' +
        '</div>' +
        '<div class="cookie-meta">' +
            '<span>' + esc(c.domain) + esc(c.path) + '</span>' +
        '</div>' +
        '<div class="cookie-value">' +
            '<input class="val-display" value="' + esc(c.value) + '" readonly>' +
        '</div>';
    },

    buildEditForm(c) {
        const esc = CMUi.escapeHtml;
        return '<form class="edit-form">' +
        '<div class="grid">' +
            '<label>' + msg("labelName") + '<input class="e-name" value="' + esc(c.name) + '" required></label>' +
            '<label>' + msg("labelValue") + '<input class="e-value" value="' + esc(c.value) + '" required></label>' +
            '<label>' + msg("labelDomain") + '<input class="e-domain" value="' + esc(c.domain) + '" required></label>' +
            '<label>' + msg("labelPath") + '<input class="e-path" value="' + esc(c.path) + '"></label>' +
            '<label>' + msg("labelSameSite") + '<select class="e-samesite">' +
                '<option value="lax"' + (c.sameSite === "lax" ? " selected" : "") + '>Lax</option>' +
                '<option value="strict"' + (c.sameSite === "strict" ? " selected" : "") + '>Strict</option>' +
                '<option value="none"' + (c.sameSite === "none" ? " selected" : "") + '>None</option>' +
            '</select></label>' +
            '<label>' + msg("labelExpires") + '<input class="e-days" type="number" min="1" value="30"></label>' +
        '</div>' +
        '<div class="row checks">' +
            '<label><input class="e-secure" type="checkbox"' + (c.secure ? " checked" : "") + '> ' + msg("labelSecure") + '</label>' +
            '<label><input class="e-httponly" type="checkbox"' + (c.httpOnly ? " checked" : "") + '> ' + msg("labelHttpOnly") + '</label>' +
        '</div>' +
        '<div class="row">' +
            '<button type="submit" class="btn primary">' + msg("btnSave") + '</button>' +
            '<button type="button" class="btn secondary btn-cancel">' + msg("btnCancel") + '</button>' +
        '</div>' +
        '</form>';
    },

    buildCreateForm(domain) {
        const esc = CMUi.escapeHtml;
        return '<form class="edit-form create-form">' +
        '<div class="grid">' +
            '<label>' + msg("labelName") + '<input class="c-name" required placeholder="' + esc(msg("placeholderName")) + '"></label>' +
            '<label>' + msg("labelValue") + '<input class="c-value" required placeholder="' + esc(msg("placeholderValue")) + '"></label>' +
            '<label>' + msg("labelDomain") + '<input class="c-domain" value="' + esc(domain) + '" required></label>' +
            '<label>' + msg("labelPath") + '<input class="c-path" value="/" placeholder="/"></label>' +
            '<label>' + msg("labelSameSite") + '<select class="c-samesite">' +
                '<option value="lax">Lax</option>' +
                '<option value="strict">Strict</option>' +
                '<option value="none">None</option>' +
            '</select></label>' +
            '<label>' + msg("labelExpires") + '<input class="c-days" type="number" min="1" value="30"></label>' +
        '</div>' +
        '<div class="row checks">' +
            '<label><input class="c-secure" type="checkbox"> ' + msg("labelSecure") + '</label>' +
            '<label><input class="c-httponly" type="checkbox"> ' + msg("labelHttpOnly") + '</label>' +
        '</div>' +
        '<div class="form-row">' +
            '<button type="submit" class="btn primary">' + msg("btnCreate") + '</button>' +
        '</div>' +
        '</form>';
    },

    readEditForm(cardEl) {
        const form = cardEl.querySelector(".edit-form");
        return {
            name: form.querySelector(".e-name").value.trim(),
            value: form.querySelector(".e-value").value.trim(),
            domain: form.querySelector(".e-domain").value.trim(),
            path: form.querySelector(".e-path").value.trim() || "/",
            sameSite: form.querySelector(".e-samesite").value,
            secure: form.querySelector(".e-secure").checked,
            httpOnly: form.querySelector(".e-httponly").checked,
            days: parseInt(form.querySelector(".e-days").value, 10) || 30
        };
    },

    readCreateForm() {
        return {
            name: document.getElementById("cName").value.trim(),
            value: document.getElementById("cValue").value.trim(),
            domain: document.getElementById("cDomain").value.trim(),
            path: document.getElementById("cPath").value.trim() || "/",
            sameSite: document.getElementById("cSameSite").value,
            secure: document.getElementById("cSecure").checked,
            httpOnly: document.getElementById("cHttpOnly").checked,
            days: parseInt(document.getElementById("cDays").value, 10) || 30
        };
    },

    // Manager tab: the create form lives inside the cookie panel as a
    // class-based form (no IDs), so it needs its own reader scoped to a root.
    readCreateFormIn(rootEl) {
        const q = sel => rootEl.querySelector(sel);
        return {
            name: q(".c-name").value.trim(),
            value: q(".c-value").value.trim(),
            domain: q(".c-domain").value.trim(),
            path: q(".c-path").value.trim() || "/",
            sameSite: q(".c-samesite").value,
            secure: q(".c-secure").checked,
            httpOnly: q(".c-httponly").checked,
            days: parseInt(q(".c-days").value, 10) || 30
        };
    },

    resetCreateForm() {
        document.getElementById("createForm").reset();
        document.getElementById("cPath").value = "/";
        document.getElementById("cDays").value = "30";
    },

    // Grow the popup to a fraction of the chrome window (2/3 width + height).
    // Browsers cap popups (approx. 800x600); anything beyond is ignored.
    async fitPopupToViewport(frac) {
        try {
            const ext = (typeof globalThis.chrome !== "undefined") ? globalThis.chrome : globalThis.chrome;
            const win = await ext.windows.getCurrent();
            if (!win) return;
            if (win.width) {
                document.body.style.width = Math.round(win.width * frac) + "px";
                document.body.style.maxWidth = "780px";
            }
            if (win.height) {
                document.body.style.minHeight = Math.round(win.height * frac) + "px";
            }
        } catch (e) {}
    }
};

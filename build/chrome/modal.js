// CMModal — shared modal module (popup + manager).
// Replaces all native dialogs (alert/confirm/prompt).
// API:
//   CMModal.confirm({ title, message, confirmLabel, cancelLabel, danger }) -> Promise<boolean>
//   CMModal.showText({ title, text })  — text/JSON viewer with a copy button
//   CMModal.custom({ title, bodyNode, buttons }) — free-form dialog, no promise
//   CMModal.close() — dismiss the current dialog
// Styling: modal.css (blur backdrop). Reuses the page's .btn classes.

const CMModal = {
    _overlay: null,
    _resolve: null,
    _keyHandler: null,

    _ensure() {
        if (this._overlay) return this._overlay;

        const overlay = document.createElement("div");
        overlay.id = "cmOverlay";
        overlay.className = "cm-overlay hidden";
        overlay.innerHTML =
            '<div class="cm-dialog" role="dialog" aria-modal="true">' +
                '<div class="cm-dialog-header">' +
                    '<h3 class="cm-dialog-title"></h3>' +
                    '<button class="btn secondary small cm-dialog-x" type="button" aria-label="X">X</button>' +
                "</div>" +
                '<div class="cm-dialog-body"></div>' +
                '<div class="cm-dialog-footer"></div>' +
            "</div>";
        document.body.appendChild(overlay);

        overlay.addEventListener("click", e => {
            if (e.target === overlay) this._dismiss();
        });
        overlay.querySelector(".cm-dialog-x").addEventListener("click", () => this._dismiss());

        this._overlay = overlay;
        return overlay;
    },

    _open({ title, bodyNode, buttons }) {
        const overlay = this._ensure();
        overlay.querySelector(".cm-dialog-title").textContent = title;

        const body = overlay.querySelector(".cm-dialog-body");
        body.innerHTML = "";
        body.appendChild(bodyNode);

        const footer = overlay.querySelector(".cm-dialog-footer");
        footer.innerHTML = "";
        buttons.forEach(b => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn " + (b.kind || "secondary");
            btn.textContent = b.label;
            btn.addEventListener("click", b.onClick);
            footer.appendChild(btn);
        });

        overlay.classList.remove("hidden");
        const primary = footer.querySelector(".btn.primary, .btn.danger") || footer.querySelector(".btn");
        if (primary) primary.focus();

        if (!this._keyHandler) {
            this._keyHandler = e => {
                if (e.key === "Escape") this._dismiss();
            };
            document.addEventListener("keydown", this._keyHandler);
        }
    },

    _close(result) {
        if (this._overlay) this._overlay.classList.add("hidden");
        const resolve = this._resolve;
        this._resolve = null;
        if (resolve) resolve(result);
    },

    _dismiss() {
        this._close(false);
    },

    close() {
        this._close(false);
    },

    // Free-form dialog with a custom body (e.g. color picker). No promise.
    custom({ title, bodyNode, buttons }) {
        this._resolve = null;
        this._open({ title, bodyNode, buttons: buttons || [] });
    },

    confirm({ title, message, confirmLabel, cancelLabel, danger }) {
        return new Promise(resolve => {
            this._resolve = resolve;
            const text = document.createElement("p");
            text.className = "cm-dialog-text";
            text.textContent = message;
            this._open({
                title: title,
                bodyNode: text,
                buttons: [
                    {
                        label: cancelLabel || msg("btnCancel"),
                        kind: "secondary",
                        onClick: () => this._close(false)
                    },
                    {
                        label: confirmLabel,
                        kind: danger ? "danger" : "primary",
                        onClick: () => this._close(true)
                    }
                ]
            });
        });
    },

    showText({ title, text }) {
        this._resolve = null;
        const area = document.createElement("textarea");
        area.className = "cm-dialog-textarea";
        area.readOnly = true;
        area.rows = 10;
        area.value = text;

        this._open({
            title: title,
            bodyNode: area,
            buttons: [
                {
                    label: msg("btnCopy"),
                    kind: "secondary",
                    onClick: async e => {
                        const btn = e && e.target ? e.target : null;
                        const done = await CMModal._copyText(text, area);
                        if (btn && done) {
                            const original = btn.textContent;
                            btn.textContent = msg("btnCopied");
                            setTimeout(() => { btn.textContent = original; }, 1500);
                        }
                    }
                },
                {
                    label: msg("btnCancel"),
                    kind: "primary",
                    onClick: () => this._close(false)
                }
            ]
        });
        area.select();
    },

    async _copyText(text, fallbackEl) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {
            try {
                fallbackEl.select();
                return document.execCommand("copy");
            } catch (e2) {
                return false;
            }
        }
    }
};

// Manager tab logic: three-column cookie chrome
// (domains -> subdomains -> cookies) with container support.
//
// Selection model:
//   selectedDomain    — base domain or "__all__" (everything)
//   selectedSubdomain — exact subdomain, "__all__" (everything) or
//                       "__domain_all__" (all cookies of the domain)
let allCookies = [];
let selectedDomain = null;
let selectedSubdomain = null;
let editingId = null;


// Reload all cookies for the active container store and repaint domains.
async function loadAllCookies() {
    try {
        allCookies = await CMCookies.fetchAll();
        renderDomains();
    } catch (e) {
        CMUi.showStatus("statusCookieAccess", "error", [e.message]);
    }
}


function getDomains(filter) {
    const map = {};
    allCookies.forEach(c => {
        const d = c.domain.replace(/^\./, "");
        const parts = d.split(".");
        const base = parts.length > 1 ? parts.slice(-2).join(".") : d;
        if (filter && !base.includes(filter)) return;
        if (!map[base]) map[base] = 0;
        map[base]++;
    });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
}


function getSubdomains(domain, filter) {
    if (domain === "__all__") {
        const map = {};
        allCookies.forEach(c => {
            const d = c.domain.replace(/^\./, "");
            if (filter && !d.includes(filter)) return;
            if (!map[d]) map[d] = 0;
            map[d]++;
        });
        return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
    }
    const map = {};
    allCookies.forEach(c => {
        const d = c.domain.replace(/^\./, "");
        if (d !== domain && !d.endsWith("." + domain)) return;
        const sub = d === domain ? domain : d;
        if (filter && !sub.includes(filter)) return;
        if (!map[sub]) map[sub] = 0;
        map[sub]++;
    });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
}


function getDomainCookies(domain) {
    return allCookies.filter(c => {
        const d = c.domain.replace(/^\./, "");
        return d === domain || d.endsWith("." + domain);
    });
}


function getSubdomainCookies(subdomain) {
    return allCookies.filter(c => c.domain.replace(/^\./, "") === subdomain);
}


// Base list for the current selection:
// "__all__" = all cookies, "__domain_all__" = all cookies of the domain.
function getSelectedCookies() {
    if (selectedSubdomain === "__all__") return allCookies.slice();
    if (selectedSubdomain === "__domain_all__") {
        if (!selectedDomain || selectedDomain === "__all__") return [];
        return getDomainCookies(selectedDomain);
    }
    if (!selectedSubdomain) return [];
    return getSubdomainCookies(selectedSubdomain);
}


function renderDomains() {
    const filter = document.getElementById("searchDomain").value.trim().toLowerCase();
    const domains = getDomains(filter);
    const container = document.getElementById("domains");
    const count = document.getElementById("domainCount");

    container.innerHTML = "";
    count.textContent = domains.length;

    const allEl = document.createElement("div");
    allEl.className = "item" + (selectedDomain === "__all__" ? " active" : "");
    allEl.innerHTML = '<span class="item-name" style="font-weight:600">' + msg("labelAll") + '</span>' +
                       '<span class="item-count">' + allCookies.length + '</span>';
    allEl.addEventListener("click", () => {
        selectedDomain = "__all__";
        selectedSubdomain = "__all__";
        editingId = null;
        renderDomains();
        renderSubdomains();
        renderCookies();
    });
    container.appendChild(allEl);

    if (!domains.length && filter) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = msg("emptyNoResults");
        container.appendChild(empty);
        return;
    }

    domains.forEach(([domain, cnt]) => {
        const el = document.createElement("div");
        el.className = "item" + (selectedDomain === domain ? " active" : "");
        el.innerHTML = '<span class="item-name">' + domain + '</span>' +
                       '<span class="item-count">' + cnt + '</span>';
        el.addEventListener("click", () => {
            selectedDomain = domain;
            selectedSubdomain = "__domain_all__";
            editingId = null;
            renderDomains();
            renderSubdomains();
            renderCookies();
        });
        container.appendChild(el);
    });
}


function renderSubdomains() {
    const container = document.getElementById("subdomains");
    const count = document.getElementById("subdomainCount");
    const filter = document.getElementById("searchSubdomain").value.trim().toLowerCase();

    container.innerHTML = "";
    editingId = null;

    if (!selectedDomain) {
        container.innerHTML = '<div class="empty">' + msg("emptySelectDomain") + '</div>';
        count.textContent = "0";
        renderCookies();
        return;
    }

    if (selectedDomain === "__all__") {
        const allSubs = getSubdomains("__all__", filter);
        count.textContent = allSubs.length;

        const allEl = document.createElement("div");
        allEl.className = "item" + (selectedSubdomain === "__all__" ? " active" : "");
        allEl.innerHTML = '<span class="item-name" style="font-weight:600">' + msg("labelAll") + '</span>' +
                           '<span class="item-count">' + allCookies.length + '</span>';
        allEl.addEventListener("click", () => {
            selectedSubdomain = "__all__";
            editingId = null;
            renderSubdomains();
            renderCookies();
        });
        container.appendChild(allEl);

        allSubs.forEach(([sub, cnt]) => {
            const el = document.createElement("div");
            el.className = "item" + (selectedSubdomain === sub ? " active" : "");
            el.innerHTML = '<span class="item-name">' + sub + '</span>' +
                           '<span class="item-count">' + cnt + '</span>';
            el.addEventListener("click", () => {
                selectedSubdomain = sub;
                editingId = null;
                renderSubdomains();
                renderCookies();
            });
            container.appendChild(el);
        });
        return;
    }

    const subs = getSubdomains(selectedDomain, filter);
    const domainCookies = getDomainCookies(selectedDomain);
    count.textContent = String(subs.length + 1);

    const allEl = document.createElement("div");
    allEl.className = "item" + (selectedSubdomain === "__domain_all__" ? " active" : "");
    allEl.innerHTML = '<span class="item-name" style="font-weight:600">' + msg("labelAll") + '</span>' +
                      '<span class="item-count">' + domainCookies.length + '</span>';
    allEl.addEventListener("click", () => {
        selectedSubdomain = "__domain_all__";
        editingId = null;
        renderSubdomains();
        renderCookies();
    });
    container.appendChild(allEl);

    if (!subs.length && filter) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = msg("emptyNoResults");
        container.appendChild(empty);
        return;
    }

    subs.forEach(([sub, cnt]) => {
        const el = document.createElement("div");
        el.className = "item" + (selectedSubdomain === sub ? " active" : "");
        el.innerHTML = '<span class="item-name">' + sub + '</span>' +
                       '<span class="item-count">' + cnt + '</span>';
        el.addEventListener("click", () => {
            selectedSubdomain = sub;
            editingId = null;
            renderSubdomains();
            renderCookies();
        });
        container.appendChild(el);
    });
}


function renderCookies() {
    const container = document.getElementById("cookieEditor");
    const count = document.getElementById("cookieCount");
    const searchQuery = document.getElementById("searchCookie").value.trim().toLowerCase();

    container.innerHTML = "";

    if (!selectedSubdomain) {
        container.innerHTML = '<div class="empty">' + msg("emptySelectSubdomain") + '</div>';
        count.textContent = "0";
        return;
    }

    let cookies = getSelectedCookies();

    if (searchQuery) {
        cookies = CMCookies.filterBySearch(cookies, searchQuery);
    }

    count.textContent = cookies.length;

    if (!cookies.length) {
        container.innerHTML = '<div class="empty">' + msg("emptyNoCookiesFor", [selectedSubdomain]) + '</div>';
        return;
    }

    cookies.forEach(c => {
        const id = c.domain + "|" + c.name + "|" + c.path;
        const isEditing = editingId === id;

        const card = document.createElement("div");
        card.className = "cookie-card";

        if (isEditing) {
            card.innerHTML = CMUi.buildEditForm(c);
            card.querySelector(".edit-form").addEventListener("submit", e => {
                e.preventDefault();
                saveEdit(c, card);
            });
            card.querySelector(".btn-cancel").addEventListener("click", () => {
                editingId = null;
                renderCookies();
            });
        } else {
            card.innerHTML = buildManageDisplayRow(c);
            card.querySelector(".btn-edit").addEventListener("click", () => {
                editingId = id;
                renderCookies();
            });
            card.querySelector(".btn-delete").addEventListener("click", () => deleteCookie(c));
        }

        container.appendChild(card);
    });

    if (cookies.length > 0) {
        const delAll = document.createElement("div");
        delAll.className = "cookie-card";
        delAll.style.textAlign = "center";
        delAll.style.cursor = "pointer";
        delAll.style.color = "var(--danger)";
        delAll.style.fontSize = "0.85em";
        delAll.textContent = msg("deleteAllCount", [String(cookies.length)]);
        delAll.addEventListener("click", deleteAllCookies);
        container.appendChild(delAll);
    }

    const createCard = document.createElement("div");
    createCard.className = "cookie-card";
    const prefillDomain = selectedSubdomain === "__all__"
        ? ""
        : selectedSubdomain === "__domain_all__" ? selectedDomain : selectedSubdomain;
    createCard.innerHTML = CMUi.buildCreateForm(prefillDomain);
    createCard.querySelector(".create-form").addEventListener("submit", e => {
        e.preventDefault();
        createCookie(createCard);
    });
    container.appendChild(createCard);
}


function buildManageDisplayRow(c) {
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
            '<button class="btn small danger btn-delete">' + msg("btnDel") + '</button>' +
        '</div>' +
    '</div>' +
    '<div class="cookie-path">' + esc(c.domain) + esc(c.path) + '</div>' +
    '<div class="cookie-value">' +
        '<input class="val-display" value="' + esc(c.value) + '" readonly>' +
    '</div>';
}


async function saveEdit(orig, cardEl) {
    try {
        const data = CMUi.readEditForm(cardEl);

        if (!data.name || !data.domain) {
            CMUi.showStatus("errorNameDomainRequired", "error");
            return;
        }

        await CMCookies.edit(orig, {
            name: data.name,
            value: data.value || orig.value,
            domain: data.domain,
            path: data.path,
            secure: data.secure,
            httpOnly: data.httpOnly,
            sameSite: data.sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (data.days * 86400)
        });

        editingId = null;
        CMUi.showStatus("statusCookieSaved", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function deleteCookie(cookie) {
    try {
        await CMCookies.remove(cookie);
        CMUi.showStatus("statusCookieDeleted", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function deleteAllCookies() {
    const searchQuery = document.getElementById("searchCookie").value.trim().toLowerCase();
    let cookies = getSelectedCookies();

    if (searchQuery) {
        cookies = CMCookies.filterBySearch(cookies, searchQuery);
    }

    if (!cookies.length) return;
    const confirmed = await CMModal.confirm({
        title: msg("titleConfirmDelete"),
        message: msg("confirmDeleteAll", [String(cookies.length)]),
        confirmLabel: msg("btnDel"),
        danger: true
    });
    if (!confirmed) return;

    await CMCookies.removeBatch(cookies);
    CMUi.showStatus("statusCookiesDeleted", "success", [String(cookies.length)]);
    await loadAllCookies();
    renderSubdomains();
    renderCookies();
}


async function createCookie(cardEl) {
    try {
        const data = CMUi.readCreateFormIn(cardEl);

        if (!data.name || !data.value || !data.domain) {
            CMUi.showStatus("errorNameValueDomainRequired", "error");
            return;
        }

        await CMCookies.set({
            name: data.name,
            value: data.value,
            domain: data.domain,
            path: data.path,
            secure: data.secure,
            httpOnly: data.httpOnly,
            sameSite: data.sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (data.days * 86400)
        });

        CMUi.showStatus("statusCookieCreated", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


function restoreContainerStore() {
    try {
        const saved = localStorage.getItem("cm-container");
        if (saved) CMCookies.setStore(saved, localStorage.getItem("cm-container-name") || null);
    } catch (e) {}
}


// Fill the container dropdown (hidden without container support or
// without user-created containers) and restore the persisted store.
async function loadContainers() {
    const bar = document.getElementById("containerBar");
    const select = document.getElementById("containerSelect");

    let identities = [];
    try {
        const ext = (typeof globalThis.chrome !== "undefined") ? globalThis.chrome : globalThis.chrome;
        if (!ext.contextualIdentities || !ext.contextualIdentities.query) throw new Error("no container support");
        identities = await ext.contextualIdentities.query({});
    } catch (e) {
        bar.classList.add("hidden");
        return;
    }

    if (!identities.length) {
        bar.classList.add("hidden");
        return;
    }

    select.innerHTML = "";
    const def = document.createElement("option");
    def.value = "firefox-default";
    def.textContent = msg("containerDefault");
    select.appendChild(def);

    identities.forEach(id => {
        const opt = document.createElement("option");
        opt.value = id.cookieStoreId;
        opt.textContent = id.name;
        if (id.colorCode) opt.dataset.color = id.colorCode;
        if (id.icon) opt.dataset.icon = id.icon;
        // Custom color override (display only) wins over the native color.
        const override = containerColorOverride(id.cookieStoreId);
        if (override) opt.dataset.color = override;
        select.appendChild(opt);
    });

    select.value = CMCookies.getStoreId() || "firefox-default";
    updateContainerColor();
    bar.classList.remove("hidden");
}


function updateContainerColor() {
    const select = document.getElementById("containerSelect");
    const dot = document.getElementById("containerDot");
    const opt = select.selectedOptions && select.selectedOptions[0];
    const color = (opt && opt.dataset.color) || "transparent";
    select.style.setProperty("--container-color", color);
    if (dot) {
        dot.style.setProperty("--container-dot-color", color === "transparent" ? "var(--text-muted)" : color);
        renderContainerDotSymbol(dot, opt);
    }
}


// The dot shows: custom symbol > native icon (SVG) > plain color dot.
function renderContainerDotSymbol(dot, opt) {
    const storeId = CMCookies.getStoreId();
    const custom = storeId ? containerSymbolOverride(storeId) : null;
    const icon = opt && opt.dataset.icon ? opt.dataset.icon : null;
    dot.classList.toggle("has-symbol", !!(custom || (icon && CONTAINER_ICON_SVGS[icon])));
    if (custom) {
        dot.textContent = custom;
    } else if (icon && CONTAINER_ICON_SVGS[icon]) {
        dot.innerHTML = CONTAINER_ICON_SVGS[icon];
    } else {
        dot.innerHTML = "";
    }
}


// Switch the working container: persist, reset the selection, reload.
async function switchContainer() {
    const select = document.getElementById("containerSelect");
    const storeId = select.value;
    const opt = select.selectedOptions && select.selectedOptions[0];
    const name = storeId === "firefox-default" ? null : (opt ? opt.textContent : storeId);

    CMCookies.setStore(storeId, name);
    try {
        localStorage.setItem("cm-container", storeId);
        localStorage.setItem("cm-container-name", name || "");
    } catch (e) {}

    updateContainerColor();
    selectedDomain = null;
    selectedSubdomain = null;
    editingId = null;
    await loadAllCookies();
    renderSubdomains();
    renderCookies();
}


// The 8 fixed Firefox container colors (contextualIdentities.update).
const CONTAINER_COLORS = [
    { name: "blue", code: "#37adff" },
    { name: "turquoise", code: "#00c79a" },
    { name: "green", code: "#51cd00" },
    { name: "yellow", code: "#ffcb00" },
    { name: "orange", code: "#ff9f00" },
    { name: "red", code: "#ff613d" },
    { name: "pink", code: "#ff4bda" },
    { name: "purple", code: "#af51f5" }
];


// The 12 fixed icons of the container API (SVGs from containericons.js).
const CONTAINER_ICONS = [
    "fingerprint", "briefcase", "dollar", "cart", "circle", "gift",
    "vacation", "food", "fruit", "pet", "tree", "chill"
];


function containerColorOverride(storeId) {
    try {
        return localStorage.getItem("cm-containercolor-" + storeId) || null;
    } catch (e) {
        return null;
    }
}

function containerSymbolOverride(storeId) {
    try {
        return localStorage.getItem("cm-containersymbol-" + storeId) || null;
    } catch (e) {
        return null;
    }
}


function openContainerStyleDialog() {
    const storeId = CMCookies.getStoreId();
    if (!storeId || storeId === "firefox-default") return;

    const select = document.getElementById("containerSelect");
    const opt = select.selectedOptions && select.selectedOptions[0];
    const currentColor = ((opt && opt.dataset.color) || "").toLowerCase();
    const currentIcon = (opt && opt.dataset.icon) || "";

    const body = document.createElement("div");

    const colorLabel = document.createElement("div");
    colorLabel.className = "cm-section-label";
    colorLabel.textContent = msg("labelColor");
    body.appendChild(colorLabel);

    const grid = document.createElement("div");
    grid.className = "cm-color-grid compact-8";
    CONTAINER_COLORS.forEach(c => {
        const swatch = document.createElement("button");
        swatch.type = "button";
        swatch.className = "cm-color-swatch" + (currentColor === c.code.toLowerCase() ? " active" : "");
        swatch.style.background = c.code;
        swatch.title = c.name;
        swatch.setAttribute("aria-label", c.name);
        swatch.addEventListener("click", async () => {
            await changeContainerColor(c.name);
            CMModal.close();
        });
        grid.appendChild(swatch);
    });
    body.appendChild(grid);

    const customColorRow = document.createElement("div");
    customColorRow.className = "cm-custom-row";
    const customColorInput = document.createElement("input");
    customColorInput.type = "color";
    customColorInput.value = /^#[0-9a-f]{6}$/i.test(currentColor) ? currentColor : "#37adff";
    customColorInput.setAttribute("aria-label", msg("labelCustomColor"));
    const customColorBtn = document.createElement("button");
    customColorBtn.type = "button";
    customColorBtn.className = "btn secondary";
    customColorBtn.textContent = msg("btnApply");
    customColorBtn.addEventListener("click", () => {
        applyCustomContainerColor(customColorInput.value);
        CMModal.close();
    });
    const customColorLabel = document.createElement("span");
    customColorLabel.textContent = msg("labelCustomColor");
    customColorRow.appendChild(customColorInput);
    customColorRow.appendChild(customColorBtn);
    customColorRow.appendChild(customColorLabel);
    body.appendChild(customColorRow);

    const iconLabel = document.createElement("div");
    iconLabel.className = "cm-section-label";
    iconLabel.textContent = msg("labelIcon");
    body.appendChild(iconLabel);

    const iconGrid = document.createElement("div");
    iconGrid.className = "cm-color-grid compact-6";
    CONTAINER_ICONS.forEach(name => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cm-icon-btn" + (currentIcon === name ? " active" : "");
        btn.innerHTML = CONTAINER_ICON_SVGS[name] || "";
        btn.title = name;
        btn.setAttribute("aria-label", name);
        btn.addEventListener("click", async () => {
            await changeContainerIcon(name);
            CMModal.close();
        });
        iconGrid.appendChild(btn);
    });
    body.appendChild(iconGrid);

    const customSymbolRow = document.createElement("div");
    customSymbolRow.className = "cm-custom-row";
    const customSymbolInput = document.createElement("input");
    customSymbolInput.type = "text";
    customSymbolInput.maxLength = 4;
    customSymbolInput.placeholder = "🚀";
    customSymbolInput.value = containerSymbolOverride(storeId) || "";
    customSymbolInput.setAttribute("aria-label", msg("labelCustomSymbol"));
    const customSymbolBtn = document.createElement("button");
    customSymbolBtn.type = "button";
    customSymbolBtn.className = "btn secondary";
    customSymbolBtn.textContent = msg("btnApply");
    customSymbolBtn.addEventListener("click", () => {
        applyCustomContainerSymbol(customSymbolInput.value.trim());
        CMModal.close();
    });
    const customSymbolLabel = document.createElement("span");
    customSymbolLabel.textContent = msg("labelCustomSymbol");
    customSymbolRow.appendChild(customSymbolInput);
    customSymbolRow.appendChild(customSymbolBtn);
    customSymbolRow.appendChild(customSymbolLabel);
    body.appendChild(customSymbolRow);

    CMModal.custom({
        title: msg("titleContainerStyle"),
        bodyNode: body,
        buttons: [
            { label: msg("btnCancel"), kind: "secondary", onClick: () => CMModal.close() }
        ]
    });
}


async function changeContainerColor(colorName) {
    const storeId = CMCookies.getStoreId();
    if (!storeId || storeId === "firefox-default") return;
    try {
        const ext = (typeof globalThis.chrome !== "undefined") ? globalThis.chrome : globalThis.chrome;
        const updated = await ext.contextualIdentities.update(storeId, { color: colorName });
        try {
            localStorage.removeItem("cm-containercolor-" + storeId);
        } catch (e) {}
        const select = document.getElementById("containerSelect");
        const opt = select.querySelector('option[value="' + storeId + '"]');
        if (opt && updated && updated.colorCode) opt.dataset.color = updated.colorCode;
        updateContainerColor();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function changeContainerIcon(iconName) {
    const storeId = CMCookies.getStoreId();
    if (!storeId || storeId === "firefox-default") return;
    try {
        const ext = (typeof globalThis.chrome !== "undefined") ? globalThis.chrome : globalThis.chrome;
        const updated = await ext.contextualIdentities.update(storeId, { icon: iconName });
        try {
            localStorage.removeItem("cm-containersymbol-" + storeId);
        } catch (e) {}
        const select = document.getElementById("containerSelect");
        const opt = select.querySelector('option[value="' + storeId + '"]');
        if (opt && updated && updated.icon) opt.dataset.icon = updated.icon;
        updateContainerColor();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


function applyCustomContainerColor(hex) {
    const storeId = CMCookies.getStoreId();
    if (!storeId || storeId === "firefox-default" || !/^#[0-9a-f]{6}$/i.test(hex)) return;
    try {
        localStorage.setItem("cm-containercolor-" + storeId, hex);
    } catch (e) {}
    const select = document.getElementById("containerSelect");
    const opt = select.querySelector('option[value="' + storeId + '"]');
    if (opt) opt.dataset.color = hex;
    updateContainerColor();
}


function applyCustomContainerSymbol(symbol) {
    const storeId = CMCookies.getStoreId();
    if (!storeId || storeId === "firefox-default") return;
    try {
        if (symbol) localStorage.setItem("cm-containersymbol-" + storeId, symbol);
        else localStorage.removeItem("cm-containersymbol-" + storeId);
    } catch (e) {}
    updateContainerColor();
}


function initEventListeners() {
    document.getElementById("refresh").addEventListener("click", () => {
        loadAllCookies().then(() => {
            renderSubdomains();
            renderCookies();
        });
    });
    document.getElementById("searchDomain").addEventListener("input", renderDomains);
    document.getElementById("searchSubdomain").addEventListener("input", renderSubdomains);
    document.getElementById("searchCookie").addEventListener("input", renderCookies);
    document.getElementById("containerSelect").addEventListener("change", switchContainer);
    document.getElementById("containerDot").addEventListener("click", openContainerStyleDialog);

    CMSettings.bindSettingsModal({
        settingsBtn: document.getElementById("settingsBtn"),
        closeSettings: document.getElementById("closeSettings"),
        settingsModal: document.getElementById("settingsModal"),
        settingsTheme: document.getElementById("settingsTheme"),
        fontSize: document.getElementById("fontSize"),
        fontSizeVal: document.getElementById("fontSizeVal"),
        themeToggle: document.getElementById("themeToggle"),
        settingsLang: document.getElementById("settingsLang"),
        accentColor: document.getElementById("accentColor"),
        accentReset: document.getElementById("accentReset"),
        editColor: document.getElementById("editColor"),
        editReset: document.getElementById("editReset"),
        onLanguageChange: async () => {
            await loadContainers();
            renderDomains();
            renderSubdomains();
            renderCookies();
        }
    });
}


async function init() {
    const { theme, font, lang } = CMSettings.load();
    await CMI18n.load(lang);
    applyI18n();
    CMSettings.updateThemeToggle(document.getElementById("themeToggle"), theme);
    document.getElementById("settingsTheme").value = theme;
    document.getElementById("fontSize").value = font;
    document.getElementById("fontSizeVal").textContent = font + "px";
    document.getElementById("settingsLang").value = lang;
    CMSettings.refreshColorUI();
    restoreContainerStore();
    initEventListeners();
    await loadContainers();
    loadAllCookies();
}

init();

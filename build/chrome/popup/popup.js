// Popup logic: load cookies for the entered domain (or the active tab),
// render editable cards, JSON import/export, settings modal wiring.
let currentCookies = [];
let editingId = null;


// Load cookies for the domain field (falling back to the active tab),
// update the container badge, and render.
async function load() {
    try {
        const input = document.getElementById("domain").value.trim();
        const host = input || await CMCookies.detectContainer();
        const subdomains = document.getElementById("subdomains").checked;

        const badge = document.getElementById("containerBadge");
        const containerName = CMCookies.getContainerName();
        if (containerName) {
            badge.textContent = containerName;
            badge.classList.remove("hidden");
        } else {
            badge.classList.add("hidden");
        }

        if (!host) {
            CMUi.showStatus("statusEnterDomain", "error");
            return;
        }

        document.getElementById("domain").value = host;
        currentCookies = await CMCookies.fetchForDomain(host, subdomains);
        render();

        if (!currentCookies.length) {
            CMUi.showStatus("statusNoCookiesFor", "error", [host]);
        }
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


function cookieId(c) {
    return c.domain + "|" + c.name + "|" + c.path;
}


function render() {
    const list = document.getElementById("cookieList");
    const empty = document.getElementById("empty");
    const count = document.getElementById("count");
    const searchQuery = document.getElementById("searchCookie").value.trim();
    const filtered = CMCookies.filterBySearch(currentCookies, searchQuery);

    list.innerHTML = "";
    count.textContent = filtered.length;

    if (!filtered.length) {
        empty.classList.remove("hidden");
        return;
    }

    empty.classList.add("hidden");

    filtered.forEach(c => {
        const id = cookieId(c);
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
                render();
            });
        } else {
            card.innerHTML = CMUi.buildDisplayRow(c);
            card.querySelector(".btn-edit").addEventListener("click", () => {
                editingId = id;
                render();
            });
            card.querySelector(".btn-delete").addEventListener("click", () => deleteCookie(c));
            card.querySelector(".btn-json").addEventListener("click", () => exportCookie(c));
        }

        list.appendChild(card);
    });

    if (filtered.length > 0) {
        const delAll = document.createElement("div");
        delAll.className = "cookie-card";
        delAll.style.textAlign = "center";
        delAll.style.cursor = "pointer";
        delAll.style.color = "var(--danger)";
        delAll.style.fontSize = "0.85em";
        delAll.textContent = msg("deleteAllCount", [String(filtered.length)]);
        delAll.addEventListener("click", deleteAll);
        list.appendChild(delAll);
    }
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
        load();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function deleteCookie(cookie) {
    try {
        await CMCookies.remove(cookie);
        CMUi.showStatus("statusCookieDeleted", "success");
        load();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function deleteAll() {
    const searchQuery = document.getElementById("searchCookie").value.trim();
    const filtered = CMCookies.filterBySearch(currentCookies, searchQuery);
    if (!filtered.length) return;
    const confirmed = await CMModal.confirm({
        title: msg("titleConfirmDelete"),
        message: msg("confirmDeleteAll", [String(filtered.length)]),
        confirmLabel: msg("btnDel"),
        danger: true
    });
    if (!confirmed) return;

    await CMCookies.removeBatch(filtered);
    CMUi.showStatus("statusCookiesDeleted", "success", [String(filtered.length)]);
    load();
}


async function createCookie(e) {
    e.preventDefault();

    try {
        const data = CMUi.readCreateForm();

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
        CMUi.resetCreateForm();
        load();
    } catch (e) {
        CMUi.showStatus("statusError", "error", [e.message]);
    }
}


async function exportCookie(c) {
    const result = await CMJson.exportSingle(c);
    if (result.success) {
        CMUi.showStatus("statusJsonCopied", "success");
    } else {
        CMModal.showText({ title: msg("btnJsonCopy"), text: result.json });
    }
}


async function exportAll() {
    const searchQuery = document.getElementById("searchCookie").value.trim();
    const filtered = CMCookies.filterBySearch(currentCookies, searchQuery);
    if (!filtered.length) {
        CMUi.showStatus("emptyNoCookiesToExport", "error");
        return;
    }
    const result = await CMJson.exportBatch(filtered);
    if (result.success) {
        CMUi.showStatus("statusCookiesCopied", "success", [String(result.count)]);
    } else {
        CMModal.showText({ title: msg("btnJsonCopy"), text: result.json });
    }
}


async function importJson() {
    const input = document.getElementById("jsonInput").value.trim();
    const result = CMJson.parse(input);

    if (result.error === "empty") {
        CMUi.showStatus("statusJsonEntered", "error");
        return;
    }
    if (result.error === "invalid") {
        CMUi.showStatus("statusInvalidJson", "error");
        return;
    }

    const count = await CMJson.importBatch(result.data);

    document.getElementById("importArea").classList.add("hidden");
    document.getElementById("jsonInput").value = "";
    CMUi.showStatus("statusCookiesImported", "success", [String(count)]);
    load();
}


function initEventListeners() {
    document.getElementById("load").addEventListener("click", load);
    document.getElementById("subdomains").addEventListener("change", load);
    document.getElementById("createForm").addEventListener("submit", createCookie);
    document.getElementById("searchCookie").addEventListener("input", render);
    document.getElementById("manageBtn").addEventListener("click", () => {
        chrome.tabs.create({ url: chrome.runtime.getURL("manage.html") });
    });

    document.getElementById("exportAll").addEventListener("click", exportAll);
    document.getElementById("importJson").addEventListener("click", () => {
        document.getElementById("importArea").classList.toggle("hidden");
    });
    document.getElementById("doImport").addEventListener("click", importJson);
    document.getElementById("cancelImport").addEventListener("click", () => {
        document.getElementById("importArea").classList.add("hidden");
        document.getElementById("jsonInput").value = "";
    });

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
        onLanguageChange: async () => { render(); }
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
    initEventListeners();
    CMUi.fitPopupToViewport(0.66);
    load();
}

init();

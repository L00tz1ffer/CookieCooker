let currentCookies = [];
let editingId = null;
let currentStoreId = null;
let currentContainerName = null;


function showStatus(msg, type) {
    const el = document.getElementById("status");
    el.textContent = msg;
    el.className = "status " + type;
    setTimeout(() => { el.className = "status hidden"; }, type === "error" ? 5000 : 3000);
}


async function getCurrentSite() {
    try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tabs.length) return null;
        const tab = tabs[0];
        currentStoreId = tab.cookieStoreId || "firefox-default";
        if (currentStoreId !== "firefox-default") {
            try {
                const ctx = await chrome.contextualIdentities.get(currentStoreId);
                currentContainerName = ctx.name;
            } catch (e) {
                currentContainerName = currentStoreId;
            }
        } else {
            currentContainerName = null;
        }
        const raw = tab.url;
        if (!raw || raw.startsWith("about:") || raw.startsWith("moz-extension:")) return null;
        return new URL(raw).hostname || null;
    } catch (e) {
        return null;
    }
}


async function fetchCookies(domain, includeSubdomains) {
    try {
        const opts = {};
        if (currentStoreId && currentStoreId !== "firefox-default") opts.storeId = currentStoreId;
        const all = await chrome.cookies.getAll(opts);
        if (!domain) return all;
        return all.filter(c => {
            const d = c.domain.replace(/^\./, "");
            if (includeSubdomains) {
                return d === domain || d.endsWith("." + domain) || domain.endsWith(d);
            }
            return d === domain;
        });
    } catch (e) {
        showStatus("Cookie-Zugriff: " + e.message, "error");
        return [];
    }
}


function filterCookies(cookies) {
    const q = document.getElementById("searchCookie").value.trim().toLowerCase();
    if (!q) return cookies;
    return cookies.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q)
    );
}


async function load() {
    try {
        const input = document.getElementById("domain").value.trim();
        const host = input || await getCurrentSite();
        const subdomains = document.getElementById("subdomains").checked;

        const badge = document.getElementById("containerBadge");
        if (currentContainerName) {
            badge.textContent = currentContainerName;
            badge.classList.remove("hidden");
        } else {
            badge.classList.add("hidden");
        }

        if (!host) {
            showStatus("Domain eingeben oder Webseite oeffnen.", "error");
            return;
        }

        document.getElementById("domain").value = host;
        currentCookies = await fetchCookies(host, subdomains);
        render();

        if (!currentCookies.length) {
            showStatus("Keine Cookies fuer '" + host + "'.", "error");
        }
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


function cookieId(c) {
    return c.domain + "|" + c.name + "|" + c.path;
}


function render() {
    const list = document.getElementById("cookieList");
    const empty = document.getElementById("empty");
    const count = document.getElementById("count");
    const filtered = filterCookies(currentCookies);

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
            card.innerHTML = buildEditForm(c);
            card.querySelector(".edit-form").addEventListener("submit", e => {
                e.preventDefault();
                saveEdit(c, card);
            });
            card.querySelector(".btn-cancel").addEventListener("click", () => {
                editingId = null;
                render();
            });
        } else {
            card.innerHTML = buildDisplayRow(c);
            card.querySelector(".btn-edit").addEventListener("click", () => {
                editingId = id;
                render();
            });
            card.querySelector(".btn-delete").addEventListener("click", () => remove(c));
            card.querySelector(".btn-json").addEventListener("click", () => exportCookieJson(c));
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
        delAll.textContent = filtered.length + " Cookie(s) loeschen";
        delAll.addEventListener("click", deleteAll);
        list.appendChild(delAll);
    }
}


function buildDisplayRow(c) {
    const flags = [];
    if (c.secure) flags.push('<span class="flag">S</span>');
    if (c.httpOnly) flags.push('<span class="flag">H</span>');
    if (c.sameSite && c.sameSite !== "unspecified") flags.push('<span class="flag">' + c.sameSite + '</span>');
    if (c.hostOnly) flags.push('<span class="flag">HO</span>');

    return '<div class="cookie-header">' +
        '<span class="cookie-name">' + c.name + '</span>' +
        '<span class="cookie-flags">' + flags.join("") + '</span>' +
        '<div class="cookie-actions">' +
            '<button class="btn small primary btn-edit">Edit</button>' +
            '<button class="btn small secondary btn-json" title="JSON kopieren">JSON</button>' +
            '<button class="btn small danger btn-delete">Del</button>' +
        '</div>' +
    '</div>' +
    '<div class="cookie-meta">' +
        '<span>' + c.domain + c.path + '</span>' +
    '</div>' +
    '<div class="cookie-value">' +
        '<input class="val-display" value="' + c.value.replace(/"/g, '&quot;') + '" readonly>' +
    '</div>';
}


function buildEditForm(c) {
    return '<form class="edit-form">' +
    '<div class="grid">' +
        '<label>Name<input class="e-name" value="' + c.name.replace(/"/g, '&quot;') + '" required></label>' +
        '<label>Wert<input class="e-value" value="' + c.value.replace(/"/g, '&quot;') + '" required></label>' +
        '<label>Domain<input class="e-domain" value="' + c.domain.replace(/"/g, '&quot;') + '" required></label>' +
        '<label>Pfad<input class="e-path" value="' + c.path.replace(/"/g, '&quot;') + '"></label>' +
        '<label>SameSite<select class="e-samesite">' +
            '<option value="lax"' + (c.sameSite === "lax" ? " selected" : "") + '>Lax</option>' +
            '<option value="strict"' + (c.sameSite === "strict" ? " selected" : "") + '>Strict</option>' +
            '<option value="none"' + (c.sameSite === "none" ? " selected" : "") + '>None</option>' +
        '</select></label>' +
        '<label>Ablauf (Tage)<input class="e-days" type="number" min="1" value="30"></label>' +
    '</div>' +
    '<div class="row checks">' +
        '<label><input class="e-secure" type="checkbox"' + (c.secure ? " checked" : "") + '> Secure</label>' +
        '<label><input class="e-httponly" type="checkbox"' + (c.httpOnly ? " checked" : "") + '> HttpOnly</label>' +
    '</div>' +
    '<div class="row">' +
        '<button type="submit" class="btn primary">Speichern</button>' +
        '<button type="button" class="btn secondary btn-cancel">Abbrechen</button>' +
    '</div>' +
    '</form>';
}


async function saveEdit(orig, cardEl) {
    try {
        const form = cardEl.querySelector(".edit-form");

        const name = form.querySelector(".e-name").value.trim();
        const value = form.querySelector(".e-value").value.trim() || orig.value;
        const domain = form.querySelector(".e-domain").value.trim();
        const path = form.querySelector(".e-path").value.trim() || "/";
        const sameSite = form.querySelector(".e-samesite").value;
        const secure = form.querySelector(".e-secure").checked;
        const httpOnly = form.querySelector(".e-httponly").checked;
        const days = parseInt(form.querySelector(".e-days").value, 10) || 30;

        if (!name || !domain) {
            showStatus("Name und Domain erforderlich.", "error");
            return;
        }

        const origProtocol = orig.secure ? "https://" : "http://";
        const origUrl = origProtocol + cleanDomain(orig.domain) + orig.path;
        const removeOpts1 = { url: origUrl, name: orig.name };
        if (currentStoreId && currentStoreId !== "firefox-default") removeOpts1.storeId = currentStoreId;
        await chrome.cookies.remove(removeOpts1);
        const removeOpts2 = { url: (orig.secure ? "http://" : "https://") + cleanDomain(orig.domain) + orig.path, name: orig.name };
        if (currentStoreId && currentStoreId !== "firefox-default") removeOpts2.storeId = currentStoreId;
        await chrome.cookies.remove(removeOpts2).catch(() => {});

        const protocol = secure ? "https://" : "http://";
        const url = protocol + cleanDomain(domain) + path;
        const setOpts = {
            url: url,
            name: name,
            value: value,
            domain: domain,
            path: path,
            secure: secure,
            httpOnly: httpOnly,
            sameSite: sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (days * 86400)
        };
        if (currentStoreId && currentStoreId !== "firefox-default") setOpts.storeId = currentStoreId;
        await chrome.cookies.set(setOpts);

        editingId = null;
        showStatus("Cookie gespeichert.", "success");
        load();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


async function remove(cookie) {
    try {
        const protocol = cookie.secure ? "https://" : "http://";
        const url = protocol + cleanDomain(cookie.domain) + cookie.path;
        const opts = { url: url, name: cookie.name };
        if (currentStoreId && currentStoreId !== "firefox-default") opts.storeId = currentStoreId;
        await chrome.cookies.remove(opts);
        const altOpts = { url: (cookie.secure ? "http://" : "https://") + cleanDomain(cookie.domain) + cookie.path, name: cookie.name };
        if (currentStoreId && currentStoreId !== "firefox-default") altOpts.storeId = currentStoreId;
        await chrome.cookies.remove(altOpts).catch(() => {});

        showStatus("Cookie geloescht.", "success");
        load();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


async function deleteAll() {
    const filtered = filterCookies(currentCookies);
    if (!filtered.length) return;
    if (!confirm(filtered.length + " Cookie(s) wirklich loeschen?")) return;

    for (const c of filtered) {
        try {
            const protocol = c.secure ? "https://" : "http://";
            const opts = { url: protocol + cleanDomain(c.domain) + c.path, name: c.name };
            if (currentStoreId && currentStoreId !== "firefox-default") opts.storeId = currentStoreId;
            await chrome.cookies.remove(opts);
            const altOpts = { url: (c.secure ? "http://" : "https://") + cleanDomain(c.domain) + c.path, name: c.name };
            if (currentStoreId && currentStoreId !== "firefox-default") altOpts.storeId = currentStoreId;
            await chrome.cookies.remove(altOpts).catch(() => {});
        } catch (e) {}
    }

    showStatus(filtered.length + " Cookie(s) geloescht.", "success");
    load();
}


async function createCookie(e) {
    e.preventDefault();

    try {
        const name = document.getElementById("cName").value.trim();
        const value = document.getElementById("cValue").value.trim();
        const domain = document.getElementById("cDomain").value.trim();
        const path = document.getElementById("cPath").value.trim() || "/";
        const sameSite = document.getElementById("cSameSite").value;
        const secure = document.getElementById("cSecure").checked;
        const httpOnly = document.getElementById("cHttpOnly").checked;
        const days = parseInt(document.getElementById("cDays").value, 10) || 30;

        if (!name || !value || !domain) {
            showStatus("Name, Wert und Domain erforderlich.", "error");
            return;
        }

        const protocol = secure ? "https://" : "http://";
        const url = protocol + cleanDomain(domain) + path;

        const setOpts = {
            url: url,
            name: name,
            value: value,
            domain: domain,
            path: path,
            secure: secure,
            httpOnly: httpOnly,
            sameSite: sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (days * 86400)
        };
        if (currentStoreId && currentStoreId !== "firefox-default") setOpts.storeId = currentStoreId;
        await chrome.cookies.set(setOpts);

        showStatus("Cookie erstellt.", "success");
        document.getElementById("createForm").reset();
        document.getElementById("cPath").value = "/";
        document.getElementById("cDays").value = "30";
        load();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("cm-theme", theme);
}


function applyFontSize(size) {
    document.documentElement.style.setProperty("--font-scale", size + "px");
    localStorage.setItem("cm-fontsize", size);
    document.getElementById("fontSizeVal").textContent = size + "px";
}


function cookieToJson(c) {
    return {
        name: c.name,
        value: c.value,
        domain: c.domain,
        path: c.path,
        secure: c.secure,
        httpOnly: c.httpOnly,
        sameSite: c.sameSite,
        expirationDate: c.expirationDate
    };
}

function cleanDomain(d) {
    return d.replace(/^\./, "");
}


function exportCookieJson(c) {
    const json = JSON.stringify(cookieToJson(c), null, 2);
    navigator.clipboard.writeText(json).then(() => {
        showStatus("JSON in Zwischenablage.", "success");
    }).catch(() => {
        prompt("JSON kopieren:", json);
    });
}


function exportAllJson() {
    const filtered = filterCookies(currentCookies);
    if (!filtered.length) {
        showStatus("Keine Cookies zum Exportieren.", "error");
        return;
    }
    const json = JSON.stringify(filtered.map(cookieToJson), null, 2);
    navigator.clipboard.writeText(json).then(() => {
        showStatus(filtered.length + " Cookie(s) als JSON kopiert.", "success");
    }).catch(() => {
        prompt("JSON kopieren:", json);
    });
}


async function importJson() {
    const input = document.getElementById("jsonInput").value.trim();
    if (!input) {
        showStatus("JSON eingeben.", "error");
        return;
    }

    let cookies;
    try {
        cookies = JSON.parse(input);
    } catch (e) {
        showStatus("Ungueltiges JSON.", "error");
        return;
    }

    if (!Array.isArray(cookies)) cookies = [cookies];

    let count = 0;
    for (const c of cookies) {
        if (!c.name || !c.domain) continue;
        try {
            const protocol = c.secure ? "https://" : "http://";
            const url = protocol + cleanDomain(c.domain) + (c.path || "/");
            const setOpts = {
                url: url,
                name: c.name,
                value: c.value || "",
                domain: c.domain,
                path: c.path || "/",
                secure: c.secure || false,
                httpOnly: c.httpOnly || false,
                sameSite: c.sameSite || "lax",
                expirationDate: c.expirationDate || Math.floor(Date.now() / 1000) + 86400
            };
            if (currentStoreId && currentStoreId !== "firefox-default") setOpts.storeId = currentStoreId;
            await chrome.cookies.set(setOpts);
            count++;
        } catch (e) {}
    }

    document.getElementById("importArea").classList.add("hidden");
    document.getElementById("jsonInput").value = "";
    showStatus(count + " Cookie(s) importiert.", "success");
    load();
}


function loadSettings() {
    const theme = localStorage.getItem("cm-theme") || "dark";
    const font = localStorage.getItem("cm-fontsize") || "13";
    applyTheme(theme);
    applyFontSize(font);
    document.getElementById("themeToggle").textContent = theme === "dark" ? "Light" : "Dark";
    document.getElementById("settingsTheme").value = theme;
    document.getElementById("fontSize").value = font;
    document.getElementById("fontSizeVal").textContent = font + "px";
}


document.getElementById("load").addEventListener("click", load);
document.getElementById("subdomains").addEventListener("change", load);
document.getElementById("createForm").addEventListener("submit", createCookie);
document.getElementById("searchCookie").addEventListener("input", render);

document.getElementById("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    document.getElementById("themeToggle").textContent = next === "dark" ? "Light" : "Dark";
    document.getElementById("settingsTheme").value = next;
});

document.getElementById("settingsBtn").addEventListener("click", () => {
    document.getElementById("settingsModal").classList.remove("hidden");
});

document.getElementById("closeSettings").addEventListener("click", () => {
    document.getElementById("settingsModal").classList.add("hidden");
});

document.getElementById("settingsModal").addEventListener("click", e => {
    if (e.target === e.currentTarget) {
        e.currentTarget.classList.add("hidden");
    }
});

document.getElementById("settingsTheme").addEventListener("change", e => {
    applyTheme(e.target.value);
    document.getElementById("themeToggle").textContent = e.target.value === "dark" ? "Light" : "Dark";
});

document.getElementById("fontSize").addEventListener("input", e => {
    applyFontSize(e.target.value);
});

document.getElementById("manageBtn").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("manage.html") });
});

document.getElementById("exportAll").addEventListener("click", exportAllJson);
document.getElementById("importJson").addEventListener("click", () => {
    document.getElementById("importArea").classList.toggle("hidden");
});
document.getElementById("doImport").addEventListener("click", importJson);
document.getElementById("cancelImport").addEventListener("click", () => {
    document.getElementById("importArea").classList.add("hidden");
    document.getElementById("jsonInput").value = "";
});

loadSettings();
load();

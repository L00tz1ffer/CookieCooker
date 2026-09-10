let allCookies = [];
let selectedDomain = null;
let selectedSubdomain = null;
let editingId = null;


function showStatus(msg, type) {
    const el = document.getElementById("status");
    el.textContent = msg;
    el.className = "status " + type;
    setTimeout(() => { el.className = "status hidden"; }, 3000);
}


async function loadAllCookies() {
    try {
        allCookies = await chrome.cookies.getAll({});
        renderDomains();
    } catch (e) {
        showStatus("Cookie-Zugriff: " + e.message, "error");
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
        if (!d.endsWith(domain) && d !== domain) return;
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
    return allCookies.filter(c => {
        const d = c.domain.replace(/^\./, "");
        return d === subdomain;
    });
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
    allEl.innerHTML = '<span class="item-name" style="font-weight:600">Alle</span>' +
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
        container.innerHTML += '<div class="empty">Keine Treffer.</div>';
        return;
    }

    domains.forEach(([domain, cnt]) => {
        const el = document.createElement("div");
        el.className = "item" + (selectedDomain === domain ? " active" : "");
        el.innerHTML = '<span class="item-name">' + domain + '</span>' +
                       '<span class="item-count">' + cnt + '</span>';
        el.addEventListener("click", () => {
            selectedDomain = domain;
            selectedSubdomain = null;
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
        container.innerHTML = '<div class="empty">Domain waehlen.</div>';
        count.textContent = "0";
        renderCookies();
        return;
    }

    if (selectedDomain === "__all__") {
        const allSubs = getSubdomains("__all__", filter);
        count.textContent = allSubs.length;

        const allEl = document.createElement("div");
        allEl.className = "item" + (selectedSubdomain === "__all__" ? " active" : "");
        allEl.innerHTML = '<span class="item-name" style="font-weight:600">Alle</span>' +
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
    count.textContent = subs.length;

    if (subs.length <= 1 && !filter) {
        selectedSubdomain = selectedDomain;
        container.innerHTML = '<div class="item active"><span class="item-name">' + selectedDomain + '</span></div>';
        renderCookies();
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
    const searchCookie = document.getElementById("searchCookie").value.trim().toLowerCase();

    container.innerHTML = "";

    if (!selectedSubdomain) {
        container.innerHTML = '<div class="empty">Subdomain waehlen.</div>';
        count.textContent = "0";
        return;
    }

    let cookies;
    if (selectedSubdomain === "__all__") {
        cookies = allCookies.slice();
    } else {
        cookies = getSubdomainCookies(selectedSubdomain);
    }

    if (searchCookie) {
        cookies = cookies.filter(c =>
            c.name.toLowerCase().includes(searchCookie) ||
            c.value.toLowerCase().includes(searchCookie) ||
            c.domain.toLowerCase().includes(searchCookie)
        );
    }

    count.textContent = cookies.length;

    if (!cookies.length) {
        container.innerHTML = '<div class="empty">Keine Cookies fuer ' + selectedSubdomain + '.</div>';
        return;
    }

    cookies.forEach(c => {
        const id = c.domain + "|" + c.name + "|" + c.path;
        const isEditing = editingId === id;

        const card = document.createElement("div");
        card.className = "cookie-card";

        if (isEditing) {
            card.innerHTML = buildEditForm(c);
            card.querySelector(".edit-form").addEventListener("submit", e => {
                e.preventDefault();
                saveEdit(c);
            });
            card.querySelector(".btn-cancel").addEventListener("click", () => {
                editingId = null;
                renderCookies();
            });
        } else {
            card.innerHTML = buildDisplayRow(c);
            card.querySelector(".btn-edit").addEventListener("click", () => {
                editingId = id;
                renderCookies();
            });
            card.querySelector(".btn-delete").addEventListener("click", () => removeCookie(c));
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
        delAll.textContent = cookies.length + " Cookie(s) loeschen";
        delAll.addEventListener("click", deleteAllCookies);
        container.appendChild(delAll);
    }

    const createCard = document.createElement("div");
    createCard.className = "cookie-card";
    createCard.innerHTML = buildCreateForm();
    createCard.querySelector(".create-form").addEventListener("submit", e => {
        e.preventDefault();
        createCookie();
    });
    container.appendChild(createCard);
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
            '<button class="btn small danger btn-delete">Del</button>' +
        '</div>' +
    '</div>' +
    '<div class="cookie-path">' + c.domain + c.path + '</div>' +
    '<div class="cookie-value">' +
        '<input class="val-display" value="' + c.value.replace(/"/g, '&quot;') + '" readonly>' +
    '</div>';
}


function buildEditForm(c) {
    return '<form class="edit-form">' +
    '<div class="form-grid">' +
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
    '<div class="form-row checks">' +
        '<label><input class="e-secure" type="checkbox"' + (c.secure ? " checked" : "") + '> Secure</label>' +
        '<label><input class="e-httponly" type="checkbox"' + (c.httpOnly ? " checked" : "") + '> HttpOnly</label>' +
    '</div>' +
    '<div class="form-row">' +
        '<button type="submit" class="btn primary">Speichern</button>' +
        '<button type="button" class="btn secondary btn-cancel">Abbrechen</button>' +
    '</div>' +
    '</form>';
}


function buildCreateForm() {
    return '<form class="edit-form create-form">' +
    '<div class="form-grid">' +
        '<label>Name<input class="c-name" required placeholder="name"></label>' +
        '<label>Wert<input class="c-value" required placeholder="wert"></label>' +
        '<label>Domain<input class="c-domain" value="' + (selectedSubdomain || "") + '" required></label>' +
        '<label>Pfad<input class="c-path" value="/" placeholder="/"></label>' +
        '<label>SameSite<select class="c-samesite">' +
            '<option value="lax">Lax</option>' +
            '<option value="strict">Strict</option>' +
            '<option value="none">None</option>' +
        '</select></label>' +
        '<label>Ablauf (Tage)<input class="c-days" type="number" min="1" value="30"></label>' +
    '</div>' +
    '<div class="form-row checks">' +
        '<label><input class="c-secure" type="checkbox"> Secure</label>' +
        '<label><input class="c-httponly" type="checkbox"> HttpOnly</label>' +
    '</div>' +
    '<div class="form-row">' +
        '<button type="submit" class="btn primary">Erstellen</button>' +
    '</div>' +
    '</form>';
}


async function saveEdit(orig) {
    try {
        const form = document.querySelector(".cookie-card .edit-form");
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

        const protocol = secure ? "https://" : "http://";
        const url = protocol + domain + path;

        await chrome.cookies.remove({ url: url, name: orig.name });
        const altProtocol = secure ? "http://" : "https://";
        await chrome.cookies.remove({ url: altProtocol + domain + path, name: orig.name }).catch(() => {});

        await chrome.cookies.set({
            url: url,
            name: name,
            value: value,
            domain: domain,
            path: path,
            secure: secure,
            httpOnly: httpOnly,
            sameSite: sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (days * 86400)
        });

        editingId = null;
        showStatus("Cookie gespeichert.", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


async function removeCookie(cookie) {
    try {
        const protocol = cookie.secure ? "https://" : "http://";
        const url = protocol + cookie.domain + cookie.path;
        await chrome.cookies.remove({ url: url, name: cookie.name });
        const altProtocol = cookie.secure ? "http://" : "https://";
        await chrome.cookies.remove({ url: altProtocol + cookie.domain + cookie.path, name: cookie.name }).catch(() => {});

        showStatus("Cookie geloescht.", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


async function deleteAllCookies() {
    const searchCookie = document.getElementById("searchCookie").value.trim().toLowerCase();
    let cookies;
    if (selectedSubdomain === "__all__") {
        cookies = allCookies.slice();
    } else {
        cookies = getSubdomainCookies(selectedSubdomain);
    }
    if (searchCookie) {
        cookies = cookies.filter(c =>
            c.name.toLowerCase().includes(searchCookie) ||
            c.value.toLowerCase().includes(searchCookie) ||
            c.domain.toLowerCase().includes(searchCookie)
        );
    }
    if (!cookies.length) return;
    if (!confirm(cookies.length + " Cookie(s) wirklich loeschen?")) return;

    for (const c of cookies) {
        try {
            const protocol = c.secure ? "https://" : "http://";
            await chrome.cookies.remove({ url: protocol + c.domain + c.path, name: c.name });
            await chrome.cookies.remove({ url: (c.secure ? "http://" : "https://") + c.domain + c.path, name: c.name }).catch(() => {});
        } catch (e) {}
    }

    showStatus(cookies.length + " Cookie(s) geloescht.", "success");
    await loadAllCookies();
    renderSubdomains();
    renderCookies();
}


async function createCookie() {
    try {
        const form = document.querySelector(".create-form");
        const name = form.querySelector(".c-name").value.trim();
        const value = form.querySelector(".c-value").value.trim();
        const domain = form.querySelector(".c-domain").value.trim();
        const path = form.querySelector(".c-path").value.trim() || "/";
        const sameSite = form.querySelector(".c-samesite").value;
        const secure = form.querySelector(".c-secure").checked;
        const httpOnly = form.querySelector(".c-httponly").checked;
        const days = parseInt(form.querySelector(".c-days").value, 10) || 30;

        if (!name || !value || !domain) {
            showStatus("Name, Wert und Domain erforderlich.", "error");
            return;
        }

        const protocol = secure ? "https://" : "http://";
        const url = protocol + domain + path;

        await chrome.cookies.set({
            url: url,
            name: name,
            value: value,
            domain: domain,
            path: path,
            secure: secure,
            httpOnly: httpOnly,
            sameSite: sameSite,
            expirationDate: Math.floor(Date.now() / 1000) + (days * 86400)
        });

        showStatus("Cookie erstellt.", "success");
        await loadAllCookies();
        renderSubdomains();
        renderCookies();
    } catch (e) {
        showStatus("Fehler: " + e.message, "error");
    }
}


function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.getElementById("themeToggle").textContent = theme === "dark" ? "Light" : "Dark";
    localStorage.setItem("cm-theme", theme);
}


function applyFontSize(size) {
    document.documentElement.style.setProperty("--font-scale", size + "px");
    localStorage.setItem("cm-fontsize", size);
    document.getElementById("fontSizeVal").textContent = size + "px";
}


function loadSettings() {
    const theme = localStorage.getItem("cm-theme") || "dark";
    const font = localStorage.getItem("cm-fontsize") || "12";
    applyTheme(theme);
    applyFontSize(font);
    document.getElementById("settingsTheme").value = theme;
    document.getElementById("fontSize").value = font;
    document.getElementById("fontSizeVal").textContent = font + "px";
}


document.getElementById("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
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
});

document.getElementById("fontSize").addEventListener("input", e => {
    applyFontSize(e.target.value);
});

document.getElementById("refresh").addEventListener("click", () => {
    loadAllCookies().then(() => {
        renderSubdomains();
        renderCookies();
    });
});

document.getElementById("searchDomain").addEventListener("input", renderDomains);
document.getElementById("searchSubdomain").addEventListener("input", renderSubdomains);
document.getElementById("searchCookie").addEventListener("input", renderCookies);

loadSettings();
loadAllCookies();

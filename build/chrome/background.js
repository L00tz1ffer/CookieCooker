// Background script: message-based cookie helpers (list/set/remove).
// Note: popup and manager currently call the cookies API directly via
// CMCookies; these handlers stay available for future callers.
console.log("[CookieManager] background loaded");

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    console.log("[CookieManager] received msg:", msg);

    if (msg.action === "list") {
        console.log("[CookieManager] listing all cookies...");
        return chrome.cookies.getAll({}).then(cookies => {
            console.log("[CookieManager] total cookies:", cookies.length);
            if (msg.domain) {
                const filtered = cookies.filter(c =>
                    c.domain === msg.domain ||
                    c.domain === "." + msg.domain ||
                    msg.domain.endsWith(c.domain.replace(/^\./, ""))
                );
                console.log("[CookieManager] filtered for", msg.domain, ":", filtered.length);
                return filtered;
            }
            return cookies;
        }).catch(e => {
            console.error("[CookieManager] list error:", e);
            return [];
        });
    }

    if (msg.action === "set") {
        const c = msg.cookie;
        return chrome.cookies.set({
            url: c.url,
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path || "/",
            secure: c.secure,
            httpOnly: c.httpOnly,
            sameSite: c.sameSite || "lax",
            expirationDate: c.expirationDate
        }).catch(e => {
            console.error("[CookieManager] set error:", e);
            throw e;
        });
    }

    if (msg.action === "remove") {
        return chrome.cookies.remove({
            url: msg.url,
            name: msg.name
        }).catch(e => {
            console.error("[CookieManager] remove error:", e);
            throw e;
        });
    }
});

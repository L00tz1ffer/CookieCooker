// CMJson — shared JSON export/import (popup + manager).
// Export prefers the clipboard and falls back to a copy dialog;
// import accepts a single object or an array of cookie objects.
const CMJson = {
    cookieToJson(c) {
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
    },

    async exportSingle(c) {
        const json = JSON.stringify(this.cookieToJson(c), null, 2);
        try {
            await navigator.clipboard.writeText(json);
            return { success: true };
        } catch (e) {
            return { success: false, json };
        }
    },

    async exportBatch(cookies) {
        if (!cookies.length) return { success: false, count: 0 };
        const json = JSON.stringify(cookies.map(c => this.cookieToJson(c)), null, 2);
        try {
            await navigator.clipboard.writeText(json);
            return { success: true, count: cookies.length };
        } catch (e) {
            return { success: false, json, count: cookies.length };
        }
    },

    parse(input) {
        const trimmed = input.trim();
        if (!trimmed) return { error: "empty" };
        try {
            const parsed = JSON.parse(trimmed);
            return { data: Array.isArray(parsed) ? parsed : [parsed] };
        } catch (e) {
            return { error: "invalid" };
        }
    },

    async importBatch(cookies) {
        let count = 0;
        for (const c of cookies) {
            if (!c.name || !c.domain) continue;
            try {
                await CMCookies.set(c);
                count++;
            } catch (e) {}
        }
        return count;
    }
};

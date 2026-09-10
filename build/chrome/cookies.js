const CMCookies = {
    _currentStoreId: null,
    _currentContainerName: null,

    getStoreId() {
        return this._currentStoreId;
    },

    getContainerName() {
        return this._currentContainerName;
    },

    setStore(storeId, containerName) {
        this._currentStoreId = storeId;
        this._currentContainerName = containerName || null;
    },

    cleanDomain(d) {
        return d.replace(/^\./, "");
    },

    _storeOpts(opts) {
        if (this._currentStoreId && this._currentStoreId !== "firefox-default") {
            opts.storeId = this._currentStoreId;
        }
        return opts;
    },

    async detectContainer() {
        try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tabs.length) return null;
            const tab = tabs[0];
            this._currentStoreId = tab.cookieStoreId || "firefox-default";
            if (this._currentStoreId !== "firefox-default") {
                try {
                    const ctx = await chrome.contextualIdentities.get(this._currentStoreId);
                    this._currentContainerName = ctx.name;
                } catch (e) {
                    this._currentContainerName = this._currentStoreId;
                }
            } else {
                this._currentContainerName = null;
            }
            const raw = tab.url;
            if (!raw || raw.startsWith("about:") || raw.startsWith("moz-extension:")) return null;
            return new URL(raw).hostname || null;
        } catch (e) {
            return null;
        }
    },

    async fetchAll() {
        const opts = {};
        this._storeOpts(opts);
        return await chrome.cookies.getAll(opts);
    },

    async fetchForDomain(domain, includeSubdomains) {
        const all = await this.fetchAll();
        if (!domain) return all;
        return all.filter(c => {
            const d = (c.domain || "").replace(/^\./, "");
            if (includeSubdomains) {
                return d === domain || d.endsWith("." + domain);
            }
            return d === domain;
        });
    },

    filterBySearch(cookies, query) {
        if (!query) return cookies;
        const q = String(query).toLowerCase();
        return cookies.filter(c =>
            String(c.name || "").toLowerCase().includes(q) ||
            String(c.value || "").toLowerCase().includes(q) ||
            String(c.domain || "").toLowerCase().includes(q)
        );
    },

    async remove(cookie) {
        const protocol = cookie.secure ? "https://" : "http://";
        const url = protocol + this.cleanDomain(cookie.domain) + cookie.path;
        const altUrl = (cookie.secure ? "http://" : "https://") + this.cleanDomain(cookie.domain) + cookie.path;
        await chrome.cookies.remove(this._storeOpts({ url, name: cookie.name }));
        await chrome.cookies.remove(this._storeOpts({ url: altUrl, name: cookie.name })).catch(() => {});
    },

    async set(cookieData) {
        const protocol = cookieData.secure ? "https://" : "http://";
        const url = protocol + this.cleanDomain(cookieData.domain) + cookieData.path;
        const opts = {
            url,
            name: cookieData.name,
            value: cookieData.value || "",
            domain: cookieData.domain,
            path: cookieData.path || "/",
            secure: cookieData.secure || false,
            httpOnly: cookieData.httpOnly || false,
            sameSite: cookieData.sameSite || "lax",
            expirationDate: cookieData.expirationDate || Math.floor(Date.now() / 1000) + 86400
        };
        await chrome.cookies.set(this._storeOpts(opts));
    },

    async edit(orig, newData) {
        await this.remove(orig);
        await this.set(newData);
    },

    async removeBatch(cookies) {
        for (const c of cookies) {
            try {
                await this.remove(c);
            } catch (e) {}
        }
    }
};

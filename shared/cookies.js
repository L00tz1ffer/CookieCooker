// CMCookies — shared cookie data layer (popup + manager).
// Wraps the cookies API, tracks the active container store (Firefox
// Multi-Account Containers), and implements delete-before-set so edits
// never leave duplicates behind.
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

    // Attach the active store to cookie API options.
    // The default store needs no storeId; real containers do.
    _storeOpts(opts) {
        if (this._currentStoreId && this._currentStoreId !== "firefox-default") {
            opts.storeId = this._currentStoreId;
        }
        return opts;
    },

    // Detect the container + hostname of the active tab.
    // Returns the hostname (or null on internal pages) and records the
    // cookie store as a side effect for subsequent operations.
    async detectContainer() {
        try {
            const tabs = await browser.tabs.query({ active: true, currentWindow: true });
            if (!tabs.length) return null;
            const tab = tabs[0];
            this._currentStoreId = tab.cookieStoreId || "firefox-default";
            if (this._currentStoreId !== "firefox-default") {
                try {
                    const ctx = await browser.contextualIdentities.get(this._currentStoreId);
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
        const base = await browser.cookies.getAll(opts);
        // Firefox Total Cookie Protection stores cookies partitioned by
        // top-level site. getAll() without partitionKey may omit them,
        // so also query partitioned cookies and merge (deduped).
        let merged = base || [];
        try {
            const partOpts = { ...opts, partitionKey: {} };
            const parted = await browser.cookies.getAll(partOpts);
            if (parted && parted.length) {
                const seen = new Set(merged.map(c => this._cookieKey(c)));
                for (const c of parted) {
                    const k = this._cookieKey(c);
                    if (!seen.has(k)) { seen.add(k); merged.push(c); }
                }
            }
        } catch (e) { /* partitionKey unsupported (Chrome/old FF) */ }
        return merged;
    },

    _cookieKey(c) {
        const pk = c.partitionKey && c.partitionKey.topLevelSite ? c.partitionKey.topLevelSite : '';
        return [c.storeId||'', c.name||'', c.domain||'', c.path||'', c.secure?'1':'0', c.httpOnly?'1':'0', pk].join('|');
    },

    async fetchForDomain(domain, includeSubdomains) {
        const all = await this.fetchAll();
        if (!domain) return all;
        const needle = this.cleanDomain(String(domain).toLowerCase());
        return all.filter(c => {
            const d = this.cleanDomain(String(c.domain || "").toLowerCase());
            if (includeSubdomains) {
                return d === needle || d.endsWith("." + needle);
            }
            return d === needle;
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

    // Remove from both http and https URLs: a cookie set under one
    // scheme is invisible to a remove() using the other scheme.
    async remove(cookie) {
        const protocol = cookie.secure ? "https://" : "http://";
        const url = protocol + this.cleanDomain(cookie.domain) + cookie.path;
        const altUrl = (cookie.secure ? "http://" : "https://") + this.cleanDomain(cookie.domain) + cookie.path;
        await browser.cookies.remove(this._storeOpts({ url, name: cookie.name }));
        await browser.cookies.remove(this._storeOpts({ url: altUrl, name: cookie.name })).catch(() => {});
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
        await browser.cookies.set(this._storeOpts(opts));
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

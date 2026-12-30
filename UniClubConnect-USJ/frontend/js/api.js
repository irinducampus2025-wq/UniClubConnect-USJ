// ============================================================================
//  VANILLA JS FETCH API CLIENT — Connects HTML/JS Frontend <-> Node.js Express
//  File: frontend/js/api.js
// ============================================================================
//  - Uses native browser fetch() with zero external libraries (no Axios/React).
//  - Sends both HttpOnly cookie (`credentials: 'include'`) and Bearer JWT
//    token (`localStorage.getItem('token')`) so auth works seamlessly whether
//    served from Express (http://localhost:5000), VS Code Live Server (:5500),
//    XAMPP Apache, or local HTML files.
//  - Provides escapeHtml() for strict XSS protection when rendering DOM templates.
// ============================================================================

(function () {
    const UCC = (window.UCC = window.UCC || {});

    // Automatically detect backend origin:
    // - On deployed cloud hosts or Express directly (e.g. :5050, :5000, :3000): use same origin.
    // - On local static hosts (VS Code Live Server :5500/:5501, XAMPP Apache :80, file://): target http://localhost:5050.
    const isFileProtocol = window.location.protocol === 'file:';
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const staticPorts = new Set(['', '80', '443', '5500', '5501']);
    const isStaticDevPort = isLocalHost && staticPorts.has(window.location.port);

    const API_ORIGIN = isFileProtocol || isStaticDevPort
        ? 'http://localhost:5050'
        : window.location.origin;

    const API_BASE = `${API_ORIGIN}/api`;

    /**
     * Escape untrusted strings before inserting into HTML template literals (XSS Defense).
     */
    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Resolve image / upload paths cleanly across Express, Live Server, XAMPP, or file://.
     */
    function resolveAssetUrl(url, fallback = 'images/usj/usj-entrance.jpg') {
        if (!url || typeof url !== 'string') return fallback;
        const trimmed = url.trim();
        if (!trimmed) return fallback;
        if (
            trimmed.startsWith('http://') ||
            trimmed.startsWith('https://') ||
            trimmed.startsWith('data:')
        ) {
            return trimmed;
        }
        if (trimmed.startsWith('/uploads/')) {
            return `${API_ORIGIN}${trimmed}`;
        }
        if (trimmed.startsWith('/images/')) {
            return trimmed.slice(1); // -> 'images/...' relative to frontend/
        }
        return trimmed;
    }

    /**
     * Build URL with encoded query parameters.
     */
    function buildUrl(path, params) {
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        const url = new URL(`${API_BASE}${cleanPath}`);
        if (params && typeof params === 'object') {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    url.searchParams.set(key, String(val));
                }
            });
        }
        return url.toString();
    }

    /**
     * Core HTTP request helper using native fetch().
     */
    async function request(method, path, options = {}) {
        const { params, body, headers = {} } = options;
        const token = localStorage.getItem('token');

        const reqHeaders = { ...headers };
        if (token) {
            reqHeaders.Authorization = `Bearer ${token}`;
        }

        const fetchOpts = {
            method,
            headers: reqHeaders,
            credentials: 'include',
        };

        if (body !== undefined && body !== null) {
            if (body instanceof FormData) {
                fetchOpts.body = body;
            } else {
                reqHeaders['Content-Type'] = 'application/json';
                fetchOpts.body = JSON.stringify(body);
            }
        }

        const response = await fetch(buildUrl(path, params), fetchOpts);
        let data = {};
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            data = await response.json().catch(() => ({}));
        }

        if (response.status === 401) {
            // Clear stale token without forcing redirect on public pages
            localStorage.removeItem('token');
        }

        if (!response.ok) {
            const err = new Error(data.message || `Request failed (${response.status})`);
            err.status = response.status;
            err.data = data;
            throw err;
        }

        return data;
    }

    function getErrMsg(err, fallback = 'Something went wrong. Please try again.') {
        return err?.data?.message || err?.message || fallback;
    }

    UCC.API_ORIGIN = API_ORIGIN;
    UCC.API_BASE = API_BASE;
    UCC.escapeHtml = escapeHtml;
    UCC.resolveAssetUrl = resolveAssetUrl;
    UCC.getErrMsg = getErrMsg;
    UCC.api = {
        request,
        get: (path, params) => request('GET', path, { params }),
        post: (path, body) => request('POST', path, { body }),
        put: (path, body) => request('PUT', path, { body }),
        patch: (path, body) => request('PATCH', path, { body }),
        delete: (path) => request('DELETE', path),
    };
})();

/**
 * app-context.js
 * Centralized utility for handling user context and dynamic UI elements without Thymeleaf.
 */

window.UserContext = null;

(function() {
    if (typeof window.API_BASE_URL !== 'undefined') return;

    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    const port = window.location.port;

    // If served from the Spring Boot backend
    if (port === '8080' || port === '8443') {
        window.API_BASE_URL = '';
    } else {
        // Being served from VS Code Live Server, file://, or separate domain
        window.API_BASE_URL = 'http://localhost:8080';
    }
})();

window.getApiUrl = function(path) {
    if (path.startsWith('http')) return path;
    const base = window.API_BASE_URL || '';
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
};

/**
 * 🛡️ GLOBAL SECURE ROUTE GUARD
 * Intercepts unauthenticated users immediately before the page even renders.
 */
(function initRouteGuard() {
    const publicPages = ['/Login.html', '/Register.html', '/index.html'];
    const currentPath = window.location.pathname;
    
    // Check if the current page is meant to be public
    const isPublicPage = publicPages.some(page => currentPath.endsWith(page)) || currentPath === '/';
    
    // We assume any HTML page inside `/pages/` that is not explicitly public is protected
    const isProtectedPage = currentPath.includes('/pages/') && !isPublicPage;

    if (isProtectedPage) {
        const token = localStorage.getItem('jwtToken');
        if (!token) {
            console.warn("🛡️ Guard Triggered: Unauthorized access attempt blocked. Redirecting to Login...");
            // Use replace to prevent back-button looping
            window.location.replace(window.location.origin + '/Login.html');
        }
    }
})();

/**
 * 🛠️ THE BIG FIX — PROXYING FETCH
 * Automatically add the JWT Authorization header to all internal API calls
 * so that we don't have to update it in every single .html file.
 */
(function() {
    const originalFetch = window.fetch;
    window.fetch = async function(...args) {
        let [resource, config] = args;
        
        // Convert request path for internal calls to include the full API URL
        if (typeof resource === 'string' && resource.includes('/billing-app/api/')) {
            if (!config) config = {};
            if (!config.headers) config.headers = {};
            
            // Auto-inject JWT header if available in localStorage
            const token = localStorage.getItem('jwtToken');
            if (token && !config.headers['Authorization']) {
                // Determine header key (standard: Authorization)
                const headers = (config.headers instanceof Headers) ? config.headers : new Headers(config.headers);
                if (!headers.has('Authorization')) {
                    headers.set('Authorization', 'Bearer ' + token);
                }
                config.headers = headers;
            }
        }
        return originalFetch(resource, config);
    };
})();

/**
 * 🛠️ DYNAMIC ICON & FONT LOADER
 * Injects Font Awesome and Inter Font Head tags if they are missing.
 * This ensures icons and proper typography work on EVERY page.
 */
(function injectCommonAssets() {
    document.addEventListener('DOMContentLoaded', () => {
        const head = document.head;
        
        // 1. Google Fonts: Inter
        if (!document.querySelector('link[href*="fonts.googleapis.com"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
            head.appendChild(link);
        }
        
        // 2. Font Awesome 6.4.0
        if (!document.querySelector('link[href*="font-awesome"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
            head.appendChild(link);
        }

        // 3. Global CSS Fixes for non-standardized pages
        const style = document.createElement('style');
        style.innerHTML = `
            body { font-family: 'Inter', sans-serif !important; }
            .nav-icon { min-width: 20px; text-align: center; margin-right: 12px; }
            .avatar { font-family: 'Inter', sans-serif !important; }
        `;
        head.appendChild(style);
    });
})();

async function fetchUserContext() {
    try {
        const token = localStorage.getItem('jwtToken');
        if (!token) {
            window.UserContext = { authStatus: 'unauthenticated', userRole: 'GUEST' };
            sessionStorage.removeItem('cachedUserContext');
            populateUserUI();
            
            // Hard redirect if we are on a protected page
            if (window.location.pathname.includes('/pages/') && !window.location.pathname.endsWith('Login.html')) {
                window.location.replace('/Login.html');
            }
            return null;
        }

        // Start both fetches in parallel for better performance
        const contextPromise = fetch(`${window.API_BASE_URL}/billing-app/api/user/context`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const profilePromise = fetch(`${window.API_BASE_URL}/billing-app/api/user/profile-details`, {
            headers: { 'Authorization': 'Bearer ' + token }
        }).catch(() => null);

        const [ctxRes, profRes] = await Promise.all([contextPromise, profilePromise]);

        if (ctxRes.ok) {
            const contextData = await ctxRes.json();
            
            if (profRes && profRes.ok) {
                const profileData = await profRes.json();
                if (profileData && profileData.user) {
                    contextData.userRole = (profileData.user.role || profileData.user.userRole || contextData.userRole || "CLIENT").toUpperCase();
                    contextData.userFullName = profileData.user.fullName || contextData.userFullName;
                    contextData.userCompanyName = profileData.user.companyName || contextData.userCompanyName;
                    contextData.userEmail = profileData.user.email || contextData.userEmail;
                    contextData.designation = profileData.user.designation || "";
                    contextData.mobileNumber = profileData.user.mobileNumber || "";
                    contextData.companyType = profileData.user.companyType || "";
                    contextData.monthlyTarget = profileData.user.monthlyTarget || 100000;
                }
            }

            window.UserContext = contextData;
            // Cache the context for instant next-page loads
            sessionStorage.setItem('cachedUserContext', JSON.stringify(contextData));
            
            populateUserUI();
            window.dispatchEvent(new CustomEvent('userContextLoaded', { detail: window.UserContext }));
            
            // If sidebar is already loaded, re-initialize it with the new role
            if (document.getElementById('appSidebar')) {
                initializeSidebarJS();
            }
            return window.UserContext;
        } else if (ctxRes.status === 401 || ctxRes.status === 403) {
            // Token is invalid or expired
            console.warn("⚠️ Token invalid or expired. Logging out.");
            localStorage.removeItem('jwtToken');
            sessionStorage.removeItem('cachedUserContext');
            
            // Hard redirect to Login
            if (window.location.pathname.includes('/pages/') && !window.location.pathname.endsWith('Login.html')) {
                window.location.replace('/Login.html');
            }
        }
    } catch (error) {
        console.error('Error fetching user context:', error);
    }
    return null;
}

function populateUserUI() {
    if (!window.UserContext) return;

    const context = window.UserContext;
    const isAuth = context.authStatus === 'authenticated';

    /**
     * 🔥 SPEED OPTIMIZATION: 
     * We use a style-based approach for bulk visibility changes to avoid 
     * multiple reflows and make it feel snappier.
     */
    let styleTag = document.getElementById('context-visibility-styles');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'context-visibility-styles';
        document.head.appendChild(styleTag);
    }

    let css = "";
    if (isAuth) {
        // Logged In
        css += `[data-auth-only] { display: revert !important; } `;
        css += `[data-auth-only][data-show-display] { display: var(--show-display) !important; } `;
        css += `[data-guest-only] { display: none !important; } `;
    } else {
        // Guest
        css += `[data-auth-only] { display: none !important; } `;
        css += `[data-guest-only] { display: revert !important; } `;
        css += `[data-guest-only][data-show-display] { display: var(--show-display) !important; } `;
    }

    // Role specific CSS rules
    // Default: hide everything with these markers 
    css += `[data-role-required], [data-role], [alt-role-required] { display: none !important; } `;

    if (context.userRole) {
        const role = context.userRole.toUpperCase();
        // Show exact matches
        css += `[data-role-required="${role}"], [data-role="${role}"], [alt-role-required="${role}"] { display: revert !important; } `;
        css += `[data-role-required="${role}"][data-show-display], [data-role="${role}"][data-show-display] { display: var(--show-display) !important; } `;
        
        // Show comma-separated matches (using attribute selector that handles spaces a bit better)
        css += `[data-role-required*="${role}"], [data-role*="${role}"] { display: revert !important; } `;
    }

    styleTag.innerHTML = css;

    // Fill elements with data-user-field attribute (one-by-one is fine for text)
    document.querySelectorAll('[data-user-field]').forEach(el => {
        const field = el.getAttribute('data-user-field');
        const value = context[field];
        if (value !== undefined && value !== null) {
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                el.value = value;
            } else {
                el.innerText = value;
            }
        }
    });

    // Handle data-show-display variable transfer to CSS
    document.querySelectorAll('[data-show-display]').forEach(el => {
        el.style.setProperty('--show-display', el.getAttribute('data-show-display'));
    });
}

/**
 * ⚡ FAST INIT
 * Use cached context immediately if available, then refresh.
 */
(function() {
    const cached = sessionStorage.getItem('cachedUserContext');
    if (cached) {
        try {
            window.UserContext = JSON.parse(cached);
            // Run population immediately if head/body is ready
            if (document.body) populateUserUI();
            else document.addEventListener('DOMContentLoaded', populateUserUI);
        } catch(e) {}
    }
})();

async function loadSidebar(activePage) {
    const sidebarContainer = document.getElementById('sidebar-container');
    if (!sidebarContainer) return;

    try {
        const response = await fetch('/fragments/sidebar.html');
        let html = await response.text();
        sidebarContainer.innerHTML = html;
        
        // Manually execute scripts in the sidebar fragment since innerHTML doesn't do it
        sidebarContainer.querySelectorAll('script').forEach(oldScript => {
            const newScript = document.createElement('script');
            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
            newScript.appendChild(document.createTextNode(oldScript.innerHTML));
            oldScript.parentNode.replaceChild(newScript, oldScript);
        });

        const links = sidebarContainer.querySelectorAll('.nav-link, .nav-sublink');
        links.forEach(link => {
            if (link.getAttribute('data-page') === activePage) {
                link.classList.add('active');
                const submenu = link.closest('.nav-submenu');
                if (submenu) {
                    submenu.classList.add('open');
                    const toggle = submenu.previousElementSibling;
                    if (toggle && toggle.classList.contains('nav-dropdown-toggle')) toggle.classList.add('open');
                }
            }
        });

        initializeSidebarJS();
    } catch (error) {
        console.error('Error loading sidebar:', error);
    }
}

function initializeSidebarJS() {
    ['inv', 'invoice'].forEach(prefix => {
        const toggle = document.getElementById(`${prefix}-toggle`);
        const submenu = document.getElementById(`${prefix}-submenu`);
        if (toggle && submenu) {
            toggle.onclick = () => {
                toggle.classList.toggle('open');
                submenu.classList.toggle('open');
            };
        }
    });

    if (window.UserContext && window.UserContext.userRole) {
        const role = window.UserContext.userRole.toUpperCase();
        const sidebar = document.getElementById('appSidebar');
        if (!sidebar) return;

        // Clean up both data-role and data-role-required elements in sidebar
        sidebar.querySelectorAll('[data-role], [data-role-required]').forEach(el => {
            const attr = el.getAttribute('data-role') || el.getAttribute('data-role-required');
            const allowedRoles = attr.split(',').map(r => r.trim().toUpperCase());
            if (!allowedRoles.includes(role)) {
                el.remove();
            }
        });
        if (role === 'ADMIN' && window.updateSidebarBadge) window.updateSidebarBadge();
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Initial UI populate from cache (if not already done)
    populateUserUI();
    
    // Always refresh context from server
    await fetchUserContext();
    
    // Check if the page has a sidebar container and needs it
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
        const activePage = sidebarContainer.getAttribute('data-active-page');
        await loadSidebar(activePage);
    }
});

/* ═══════════════════════════════════════════════════════════════
   GROME BROWSER — Renderer (Tab Manager + Smart URL Bar)
   ═══════════════════════════════════════════════════════════════ */

const HOME_URL = 'https://www.google.com';

// SVG icon strings for the maximize / restore button
const MAXIMIZE_SVG = '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 0v10h10V0H0zm1 1h8v8H1V1z" fill="currentColor"/></svg>';
const RESTORE_SVG  = '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M3 0v3H0v7h7V7h3V0H3zm4 9H1V4h6v5zm2-3H8V3H4V1h5v5z" fill="currentColor"/></svg>';

class GromeBrowser {
  constructor() {
    this.tabs       = new Map();   // id → tab data
    this.tabOrder   = [];          // ordered list of ids
    this.activeTabId = null;
    this.nextTabId   = 1;

    this.cacheElements();
    this.bindEvents();
    this.createTab(HOME_URL);
  }

  /* ── DOM References ── */
  cacheElements() {
    this.el = {
      tabBar:       document.getElementById('tab-bar'),
      newTabBtn:    document.getElementById('new-tab-btn'),
      backBtn:      document.getElementById('back-btn'),
      forwardBtn:   document.getElementById('forward-btn'),
      reloadBtn:    document.getElementById('reload-btn'),
      homeBtn:      document.getElementById('home-btn'),
      urlInput:     document.getElementById('url-input'),
      webviewBox:   document.getElementById('webview-container'),
      loadingBar:   document.getElementById('loading-bar'),
      minimizeBtn:  document.getElementById('minimize-btn'),
      maximizeBtn:  document.getElementById('maximize-btn'),
      closeBtn:     document.getElementById('close-btn'),
    };
  }

  /* ── Event Binding ── */
  bindEvents() {
    const { el } = this;

    // Tabs
    el.newTabBtn.addEventListener('click', () => this.createTab(HOME_URL));

    // Navigation buttons
    el.backBtn.addEventListener('click',    () => this.goBack());
    el.forwardBtn.addEventListener('click', () => this.goForward());
    el.reloadBtn.addEventListener('click',  () => this.reload());
    el.homeBtn.addEventListener('click',    () => this.goHome());

    // URL bar — Enter to navigate, focus to select all
    el.urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { this.navigate(el.urlInput.value); el.urlInput.blur(); }
    });
    el.urlInput.addEventListener('focus', () => el.urlInput.select());

    // Window controls
    el.minimizeBtn.addEventListener('click', () => window.gromeAPI.minimize());
    el.maximizeBtn.addEventListener('click', () => window.gromeAPI.maximize());
    el.closeBtn.addEventListener('click',    () => window.gromeAPI.close());

    // Maximize / restore icon swap
    window.gromeAPI.onWindowStateChanged((isMaximized) => {
      el.maximizeBtn.innerHTML = isMaximized ? RESTORE_SVG : MAXIMIZE_SVG;
    });

    // Links that open new windows → new tab
    window.gromeAPI.onOpenNewTab((url) => this.createTab(url));

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleShortcut(e));
  }

  handleShortcut(e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key === 't')             { e.preventDefault(); this.createTab(HOME_URL); }
    else if (ctrl && e.key === 'w')        { e.preventDefault(); if (this.activeTabId) this.closeTab(this.activeTabId); }
    else if (ctrl && e.key === 'l')        { e.preventDefault(); this.el.urlInput.focus(); }
    else if (e.key === 'F5' || (ctrl && e.key === 'r')) { e.preventDefault(); this.reload(); }
    else if (e.altKey && e.key === 'ArrowLeft')  { e.preventDefault(); this.goBack(); }
    else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); this.goForward(); }
    else if (ctrl && e.key === 'Tab')      { e.preventDefault(); this.cycleTab(e.shiftKey ? -1 : 1); }
  }

  /* ═══════════════════════════════════════════════════════════
     SMART URL PROCESSING
     ═══════════════════════════════════════════════════════════ */
  processUrl(input) {
    input = input.trim();
    if (!input) return HOME_URL;

    // 1. Already has a protocol → use as-is
    if (/^(https?|file|ftp|chrome):\/\//i.test(input)) return input;

    // 2. localhost or 127.x.x.x → prepend http
    if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(input)) return 'http://' + input;

    // 3. IP address → prepend http
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/|$)/.test(input)) return 'http://' + input;

    // 4. Contains a dot & no spaces → treat as a URL
    if (input.includes('.') && !input.includes(' ')) return 'https://' + input;

    // 5. Fallback → Google search
    return `https://www.google.com/search?q=${encodeURIComponent(input)}`;
  }

  /* ═══════════════════════════════════════════════════════════
     NAVIGATION
     ═══════════════════════════════════════════════════════════ */
  navigate(raw) {
    const url = this.processUrl(raw);
    const tab = this.tabs.get(this.activeTabId);
    if (tab?.webview) {
      tab.webview.loadURL(url);
      this.el.urlInput.value = url;
    }
  }

  goBack()    { const wv = this.activeWebview(); if (wv?.canGoBack())    wv.goBack(); }
  goForward() { const wv = this.activeWebview(); if (wv?.canGoForward()) wv.goForward(); }
  reload()    { const wv = this.activeWebview(); wv?.reload(); }
  goHome()    { this.navigate(HOME_URL); }

  activeWebview() {
    return this.tabs.get(this.activeTabId)?.webview ?? null;
  }

  /* ═══════════════════════════════════════════════════════════
     TAB MANAGEMENT
     ═══════════════════════════════════════════════════════════ */
  createTab(url = HOME_URL) {
    const id = this.nextTabId++;

    // ── webview element ──
    const webview = document.createElement('webview');
    webview.setAttribute('src', url);
    webview.setAttribute('allowpopups', '');
    webview.classList.add('tab-webview');
    webview.style.display = 'none';

    // ── tab strip element ──
    const tabEl = document.createElement('div');
    tabEl.classList.add('tab');
    tabEl.dataset.tabId = id;

    const favicon  = document.createElement('img');
    favicon.classList.add('tab-favicon');
    favicon.style.display = 'none';
    favicon.addEventListener('error', () => { favicon.style.display = 'none'; });

    const titleSpan = document.createElement('span');
    titleSpan.classList.add('tab-title');
    titleSpan.textContent = 'New Tab';

    const closeBtn = document.createElement('button');
    closeBtn.classList.add('tab-close');
    closeBtn.innerHTML = '&#215;';
    closeBtn.title = 'Close tab';
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.closeTab(id); });

    tabEl.append(favicon, titleSpan, closeBtn);
    tabEl.addEventListener('click', () => this.switchTab(id));

    // ── Store ──
    const tab = { id, webview, tabEl, titleSpan, favicon, url, title: 'New Tab' };
    this.tabs.set(id, tab);
    this.tabOrder.push(id);

    // ── Webview lifecycle events ──
    this.attachWebviewEvents(tab);

    // ── DOM insert ──
    this.el.tabBar.appendChild(tabEl);
    this.el.webviewBox.appendChild(webview);

    // ── Activate ──
    this.switchTab(id);
    tabEl.scrollIntoView({ behavior: 'smooth', inline: 'end' });

    return tab;
  }

  attachWebviewEvents(tab) {
    const { webview, id } = tab;

    webview.addEventListener('did-start-loading', () => {
      tab.tabEl.classList.add('loading');
      if (this.activeTabId === id) this.setLoading(true);
    });

    webview.addEventListener('did-stop-loading', () => {
      tab.tabEl.classList.remove('loading');
      if (this.activeTabId === id) {
        this.setLoading(false);
        this.refreshNavButtons();
      }
    });

    webview.addEventListener('did-navigate', (e) => {
      tab.url = e.url;
      if (this.activeTabId === id) {
        this.el.urlInput.value = e.url;
        this.refreshNavButtons();
      }
    });

    webview.addEventListener('did-navigate-in-page', (e) => {
      if (e.isMainFrame) {
        tab.url = e.url;
        if (this.activeTabId === id) {
          this.el.urlInput.value = e.url;
          this.refreshNavButtons();
        }
      }
    });

    webview.addEventListener('page-title-updated', (e) => {
      tab.title = e.title;
      tab.titleSpan.textContent = e.title;
      tab.titleSpan.title       = e.title;
    });

    webview.addEventListener('page-favicon-updated', (e) => {
      if (e.favicons?.length) {
        tab.favicon.src = e.favicons[0];
        tab.favicon.style.display = 'block';
      }
    });
  }

  switchTab(id) {
    // deactivate old
    const prev = this.tabs.get(this.activeTabId);
    if (prev) {
      prev.webview.style.display = 'none';
      prev.tabEl.classList.remove('active');
    }

    // activate new
    this.activeTabId = id;
    const tab = this.tabs.get(id);
    if (tab) {
      tab.webview.style.display = 'flex';
      tab.tabEl.classList.add('active');
      this.el.urlInput.value = tab.url;
      this.setLoading(tab.tabEl.classList.contains('loading'));
      this.refreshNavButtons();
    }
  }

  closeTab(id) {
    const tab = this.tabs.get(id);
    if (!tab) return;

    tab.webview.remove();
    tab.tabEl.remove();
    this.tabs.delete(id);
    this.tabOrder = this.tabOrder.filter(t => t !== id);

    if (this.activeTabId === id) {
      if (this.tabOrder.length) {
        // switch to the rightmost remaining tab
        this.switchTab(this.tabOrder[this.tabOrder.length - 1]);
      } else {
        // all tabs closed → open a fresh one
        this.createTab(HOME_URL);
      }
    }
  }

  cycleTab(direction) {
    if (this.tabOrder.length <= 1) return;
    const idx  = this.tabOrder.indexOf(this.activeTabId);
    const next = (idx + direction + this.tabOrder.length) % this.tabOrder.length;
    this.switchTab(this.tabOrder[next]);
  }

  /* ═══════════════════════════════════════════════════════════
     UI HELPERS
     ═══════════════════════════════════════════════════════════ */
  setLoading(on) {
    this.el.loadingBar.classList.toggle('active', on);
  }

  refreshNavButtons() {
    const wv = this.activeWebview();
    try {
      this.el.backBtn.disabled    = !(wv?.canGoBack());
      this.el.forwardBtn.disabled = !(wv?.canGoForward());
    } catch {
      this.el.backBtn.disabled    = true;
      this.el.forwardBtn.disabled = true;
    }
  }
}

/* ── Boot ── */
document.addEventListener('DOMContentLoaded', () => {
  window.gromeBrowser = new GromeBrowser();
});

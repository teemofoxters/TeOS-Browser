(() => {
  'use strict';

  const listeners = Object.create(null);
  const pendingInvokes = new Map();
  let invokeCounter = 0;
  let latestState = null;

  function emit(channel, payload) {
    const arr = listeners[channel];
    if (!arr || !arr.length) return;
    for (const cb of arr) {
      try { cb(payload); } catch (err) { console.error('TeOS listener error:', channel, err); }
    }
  }

  function register(channel, cb) {
    if (typeof cb !== 'function') return;
    if (!listeners[channel]) listeners[channel] = [];
    listeners[channel].push(cb);
  }

  function safeParse(str) {
    if (str == null || str === '') return undefined;
    if (typeof str !== 'string') return str;
    try { return JSON.parse(str); } catch { return str; }
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hostFromUrl(url) {
    if (!url || url === 'about:blank' || url.startsWith('teos://') || url.startsWith('lin://')) {
      return '';
    }
    try {
      return new URL(url).hostname.replace(/^www\./i, '');
    } catch {
      return url.slice(0, 48);
    }
  }

  function anyDesktopOverlayOpen() {
    const dialogs = [...document.querySelectorAll('dialog')].some(d => d.open && d.id !== 'mobileTabSwitcher');
    const themeMenu = document.getElementById('themeMenu');
    const panel = document.getElementById('panel');
    const crash = document.getElementById('crashOverlay');
    const dl = document.getElementById('downloadsPopover');
    const mp = document.getElementById('mediaPlayerPopover');
    return dialogs
      || (themeMenu && !themeMenu.classList.contains('hidden'))
      || (panel && !panel.classList.contains('hidden'))
      || (crash && !crash.classList.contains('hidden'))
      || (dl && !dl.classList.contains('hidden'))
      || (mp && !mp.classList.contains('hidden'));
  }

  function updateMobileTabCounter() {
    const countEl = document.getElementById('mobTabCount');
    const btn = document.getElementById('mobTabSwitcherBtn');
    if (!countEl || !btn || !latestState) return;
    const tabs = Array.isArray(latestState.tabs) ? latestState.tabs : [];
    const count = tabs.length || 1;
    countEl.textContent = count > 99 ? ':D' : String(count);
    const activeTab = tabs.find(t => t.id === latestState.selectedId);
    btn.classList.toggle('is-private', !!(activeTab && activeTab.isPrivate));
    const dlg = document.getElementById('mobileTabSwitcher');
    if (dlg && dlg.open) {
      renderMobileTabSwitcher();
    }
  }

  function updateQuickBarState() {
    const bar = document.querySelector('#themeMenu .mob-menu-quickbar');
    if (!bar || !latestState) return;
    const backBtn = bar.querySelector('[data-mob-q="back"]');
    const fwdBtn = bar.querySelector('[data-mob-q="forward"]');
    if (backBtn) backBtn.disabled = !latestState.canGoBack;
    if (fwdBtn) fwdBtn.disabled = !latestState.canGoForward;
  }

  function closeThemeMenuClean() {
    const menu = document.getElementById('themeMenu');
    if (!menu || menu.classList.contains('hidden')) return;
    const backdrop = document.getElementById('menuBackdrop');
    if (backdrop) {
      backdrop.click();
    } else {
      menu.classList.remove('open');
      menu.classList.add('hidden');
    }
  }

  function injectMenuQuickBar() {
    const menu = document.getElementById('themeMenu');
    if (!menu || menu.classList.contains('hidden')) return;
    if (menu.querySelector('.mob-menu-quickbar')) {
      updateQuickBarState();
      return;
    }
    const bar = document.createElement('div');
    bar.className = 'mob-menu-quickbar';
    bar.innerHTML = `
      <button type="button" data-mob-q="back" aria-label="Back">‹</button>
      <button type="button" data-mob-q="forward" aria-label="Forward">›</button>
      <button type="button" data-mob-q="reload" aria-label="Reload">↻</button>
      <button type="button" data-mob-q="bookmark" aria-label="Bookmark">☆</button>
      <button type="button" data-mob-q="player" aria-label="Player">♫</button>
      <button type="button" data-mob-q="settings" aria-label="Settings">⚙</button>
    `;
    bar.addEventListener('click', e => {
      const btn = e.target.closest('button[data-mob-q]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.mobQ;
      if (act === 'back') {
        document.getElementById('back')?.click();
        closeThemeMenuClean();
      } else if (act === 'forward') {
        document.getElementById('forward')?.click();
        closeThemeMenuClean();
      } else if (act === 'reload') {
        document.getElementById('reload')?.click();
        closeThemeMenuClean();
      } else if (act === 'bookmark') {
        closeThemeMenuClean();
        setTimeout(() => document.getElementById('bookmark')?.click(), 40);
      } else if (act === 'player') {
        closeThemeMenuClean();
        setTimeout(() => document.getElementById('mediaPlayerButton')?.click(), 40);
      } else if (act === 'settings') {
        closeThemeMenuClean();
        setTimeout(() => document.getElementById('settingsButton')?.click(), 40);
      }
    });
    menu.prepend(bar);
    updateQuickBarState();
  }

  function renderMobileTabSwitcher() {
    const grid = document.getElementById('mobTabGrid');
    const titleEl = document.getElementById('mobSwitcherCount');
    if (!grid) return;
    const tabs = Array.isArray(latestState?.tabs) ? latestState.tabs : [];
    const selectedId = latestState?.selectedId || '';
    if (titleEl) titleEl.textContent = String(tabs.length || 1);

    grid.innerHTML = tabs.map(tab => {
      const active = tab.id === selectedId;
      const isHome = !tab.url || tab.url === 'about:blank' || tab.url.startsWith('teos://') || tab.url.startsWith('lin://');
      const host = isHome ? '' : hostFromUrl(tab.url);
      const label = (tab.title && tab.title.trim()) ? tab.title.trim() : (tab.isPrivate ? 'Приватная вкладка' : 'Новая вкладка');
      const icon = tab.favicon
        ? `<img class="mob-tab-fav" src="${esc(tab.favicon)}" alt="">`
        : `<span class="mob-tab-glyph">${tab.isPrivate ? '◉' : '◇'}</span>`;
      const priv = tab.isPrivate ? '<span class="mob-tab-priv">Приватно</span>' : '';
      return `
        <div class="mob-tab-card ${active ? 'active' : ''} ${tab.isPrivate ? 'private' : ''}" data-tab-id="${esc(tab.id)}" role="button" tabindex="0">
          <div class="mob-tab-card-head">
            ${icon}
            <span class="mob-tab-card-title">${esc(label)}</span>
            <button type="button" class="mob-tab-card-close" data-close-tab-id="${esc(tab.id)}" aria-label="Close tab">×</button>
          </div>
          <div class="mob-tab-card-body">
            ${priv}
            <span class="mob-tab-card-host">${esc(host || 'TeOS Start')}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function buildChromeMobileControls() {
    const navline = document.querySelector('.navline');
    if (!navline || document.getElementById('mobNewTab')) return;

    // Add crisp Chrome-style house outline SVG inside #home (CSS shows SVG on phones, keeps glyph on tablets)
    const homeBtn = document.getElementById('home');
    if (homeBtn && !homeBtn.querySelector('.mob-svg')) {
      homeBtn.insertAdjacentHTML(
        'beforeend',
        '<svg class="mob-svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5"/></svg>'
      );
    }

    // Add crisp Chrome-style info circle inside #security (CSS shows SVG on phones, keeps glyph on tablets)
    const securityEl = document.getElementById('security');
    if (securityEl && !securityEl.querySelector('.mob-svg')) {
      securityEl.insertAdjacentHTML(
        'beforeend',
        '<svg class="mob-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none"/></svg>'
      );
    }

    // Create mobile Tab Switcher <dialog>
    let dlg = document.getElementById('mobileTabSwitcher');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'mobileTabSwitcher';
      dlg.className = 'mob-tab-switcher';
      dlg.innerHTML = `
        <div class="mob-switcher-head">
          <button type="button" class="mob-switcher-new" id="mobSwNewTab">＋ Новая вкладка</button>
          <button type="button" class="mob-switcher-priv" id="mobSwNewPriv">◉ Приватная</button>
          <span class="mob-switcher-badge" id="mobSwitcherCount">1</span>
          <button type="button" class="mob-switcher-close" id="mobSwClose" aria-label="Close">×</button>
        </div>
        <div class="mob-tab-grid" id="mobTabGrid"></div>
      `;
      document.body.appendChild(dlg);

      dlg.querySelector('#mobSwNewTab').addEventListener('click', () => {
        dlg.close();
        document.getElementById('newTab')?.click();
      });
      dlg.querySelector('#mobSwNewPriv').addEventListener('click', () => {
        dlg.close();
        window.lin.command('new-private');
      });
      dlg.querySelector('#mobSwClose').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', e => {
        if (e.target === dlg) {
          dlg.close();
          return;
        }
        const closeBtn = e.target.closest('[data-close-tab-id]');
        if (closeBtn) {
          e.stopPropagation();
          window.lin.command('close-tab', { id: closeBtn.dataset.closeTabId });
          return;
        }
        const card = e.target.closest('[data-tab-id]');
        if (card) {
          window.lin.command('select-tab', { id: card.dataset.tabId });
          dlg.close();
        }
      });
      dlg.addEventListener('close', () => {
        if (!anyDesktopOverlayOpen()) {
          window.lin.command('overlay-state', { active: false, topInset: 0 });
        }
      });
    }

    // Append Chrome-style controls: [ + ] [ [N] ] [ ⋮ ]
    const newTabBtn = document.createElement('button');
    newTabBtn.type = 'button';
    newTabBtn.id = 'mobNewTab';
    newTabBtn.className = 'icon mob-chrome-btn';
    newTabBtn.setAttribute('aria-label', 'New tab');
    newTabBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    newTabBtn.addEventListener('click', () => document.getElementById('newTab')?.click());

    const tabCountBtn = document.createElement('button');
    tabCountBtn.type = 'button';
    tabCountBtn.id = 'mobTabSwitcherBtn';
    tabCountBtn.className = 'icon mob-chrome-btn mob-tab-count-btn';
    tabCountBtn.setAttribute('aria-label', 'Tabs');
    tabCountBtn.innerHTML = '<span class="mob-tab-count-box" id="mobTabCount">1</span>';
    tabCountBtn.addEventListener('click', () => {
      closeThemeMenuClean();
      renderMobileTabSwitcher();
      if (!dlg.open) {
        dlg.showModal();
        window.lin.command('overlay-state', { active: true, topInset: 0 });
      }
    });

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.id = 'mobMenuBtn';
    menuBtn.className = 'icon mob-chrome-btn';
    menuBtn.setAttribute('aria-label', 'Menu');
    menuBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="12" cy="18.5" r="1.75"/></svg>';
    menuBtn.addEventListener('click', () => document.getElementById('menuButton')?.click());

    navline.appendChild(newTabBtn);
    navline.appendChild(tabCountBtn);
    navline.appendChild(menuBtn);

    // Observe #themeMenu to prepend Chrome quick-action icon row when opened on phones
    const themeMenu = document.getElementById('themeMenu');
    if (themeMenu && typeof MutationObserver === 'function') {
      new MutationObserver(() => {
        if (!themeMenu.classList.contains('hidden')) {
          injectMenuQuickBar();
        }
      }).observe(themeMenu, { childList: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  window.__teosReceiveEvent = (channel, jsonStr) => {
    const parsed = safeParse(jsonStr);
    if (channel === 'browser:state' && parsed && typeof parsed === 'object') {
      latestState = parsed;
    }
    emit(channel, parsed);
    if (channel === 'browser:state') {
      requestAnimationFrame(() => {
        updateMobileTabCounter();
        updateQuickBarState();
        reportChromeHeight();
        reportThemeBarColor();
      });
    }
  };

  window.__teosResolveInvoke = (reqId, jsonStr) => {
    const entry = pendingInvokes.get(reqId);
    if (!entry) return;
    clearTimeout(entry.timer);
    pendingInvokes.delete(reqId);
    entry.resolve(safeParse(jsonStr));
  };

  function invokeNative(channel, payload, fallback) {
    if (!window.AndroidLin || typeof window.AndroidLin.invoke !== 'function') {
      return Promise.resolve(fallback);
    }
    const reqId = `inv_${++invokeCounter}_${Date.now()}`;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        if (pendingInvokes.has(reqId)) {
          pendingInvokes.delete(reqId);
          resolve(fallback);
        }
      }, 6500);
      pendingInvokes.set(reqId, { resolve, timer });
      try {
        window.AndroidLin.invoke(reqId, channel, JSON.stringify(payload || {}));
      } catch (err) {
        clearTimeout(timer);
        pendingInvokes.delete(reqId);
        resolve(fallback);
      }
    });
  }

  window.lin = {
    command: (type, value) => {
      const payload = {
        type,
        ...(value === undefined ? {} : (typeof value === 'object' && value !== null ? value : { value }))
      };
      try {
        window.AndroidLin?.command(JSON.stringify(payload));
      } catch (err) {
        console.error('AndroidLin.command failed:', type, err);
      }
    },
    onState: cb => register('browser:state', cb),
    onBookmarkRequest: cb => register('browser:bookmark-request', cb),
    saveBookmark: page => {
      try {
        window.AndroidLin?.saveBookmark(JSON.stringify(page || {}));
      } catch {}
    },
    onBookmarkSave: cb => register('browser:bookmark-save', cb),
    onPipResult: cb => register('browser:pip-result', cb),
    onAccountResult: cb => register('browser:account-result', cb),
    onAccountSyncData: cb => register('browser:account-sync-data', cb),
    onMaterialUnlockResult: cb => register('browser:material-unlock-result', cb),
    onPageSnapshot: cb => register('browser:page-snapshot', cb),
    onFindResult: cb => register('browser:find-result', cb),
    onPromptGroup: cb => register('browser:prompt-group', cb),
    onEasterEgg: cb => register('browser:easter-egg', cb),
    onAdminUnlock: cb => register('browser:admin-unlock', cb),
    onSystemStats: cb => register('browser:system-stats', cb),
    getTabMedia: () => invokeNative('media:state', {}, { active: false }),
    controlTabMedia: payload => invokeNative('media:control', payload || {}, { ok: false }),
    checkUpdates: () => invokeNative('updates:check', {}, { ok: false, status: 'error', error: 'Offline' })
  };

  // Capture blob: / data: <a download="..."> exports (e.g. .teosprofile, bookmarks JSON)
  const blobRegistry = new Map();
  const origCreateObjectURL = URL.createObjectURL.bind(URL);
  const origRevokeObjectURL = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = obj => {
    const u = origCreateObjectURL(obj);
    if (obj instanceof Blob) blobRegistry.set(u, obj);
    return u;
  };
  URL.revokeObjectURL = u => {
    setTimeout(() => {
      blobRegistry.delete(u);
      try { origRevokeObjectURL(u); } catch {}
    }, 3000);
  };

  const origAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const dlName = this.getAttribute('download') || this.download;
    const href = this.getAttribute('href') || this.href || '';
    if (dlName && window.AndroidLin && typeof window.AndroidLin.saveExportFile === 'function') {
      if (href.startsWith('data:')) {
        window.AndroidLin.saveExportFile(dlName, href);
        return;
      }
      if (href.startsWith('blob:')) {
        const blob = blobRegistry.get(href);
        const saveBlob = b => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              window.AndroidLin.saveExportFile(dlName, reader.result);
            }
          };
          reader.readAsDataURL(b);
        };
        if (blob) {
          saveBlob(blob);
          return;
        }
        fetch(href).then(r => r.blob()).then(saveBlob).catch(() => {});
        return;
      }
    }
    return origAnchorClick.apply(this, arguments);
  };

  // Report live #chrome height and effective theme color to Android
  let lastReportedChromeH = -1;
  function reportChromeHeight() {
    const chrome = document.getElementById('chrome');
    if (!chrome) return;
    const rect = chrome.getBoundingClientRect();
    const h = Math.ceil(rect.height || 56);
    if (h > 0 && h !== lastReportedChromeH) {
      lastReportedChromeH = h;
      document.documentElement.style.setProperty('--android-chrome-h', h + 'px');
      if (window.AndroidLin && typeof window.AndroidLin.setChromeHeight === 'function') {
        window.AndroidLin.setChromeHeight(h);
      }
    }
  }

  function parseRgba(str) {
    const m = String(str || '').match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
  }

  let lastBarSig = '';
  function reportThemeBarColor() {
    if (!window.AndroidLin || typeof window.AndroidLin.setSystemBarColor !== 'function') return;
    const chrome = document.getElementById('chrome');
    const bodyBg = parseRgba(getComputedStyle(document.body).backgroundColor) || [24, 32, 48, 1];
    const chromeBg = chrome ? parseRgba(getComputedStyle(chrome).backgroundColor) : null;
    let r = bodyBg[0], g = bodyBg[1], b = bodyBg[2];
    if (chromeBg && chromeBg[3] > 0.05) {
      const a = chromeBg[3];
      r = Math.round(chromeBg[0] * a + bodyBg[0] * (1 - a));
      g = Math.round(chromeBg[1] * a + bodyBg[1] * (1 - a));
      b = Math.round(chromeBg[2] * a + bodyBg[2] * (1 - a));
    }
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const lightIcons = lum < 145;
    const sig = `${r},${g},${b},${lightIcons}`;
    if (sig === lastBarSig) return;
    lastBarSig = sig;
    try { window.AndroidLin.setSystemBarColor(r, g, b, lightIcons); } catch {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('android-port');
    buildChromeMobileControls();
    reportChromeHeight();
    reportThemeBarColor();
    const chrome = document.getElementById('chrome');
    if (chrome && typeof ResizeObserver === 'function') {
      new ResizeObserver(reportChromeHeight).observe(chrome);
    }
    if (typeof MutationObserver === 'function') {
      new MutationObserver(() => {
        setTimeout(() => {
          reportChromeHeight();
          reportThemeBarColor();
        }, 40);
      }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-md3-palette'] });
    }
    window.addEventListener('resize', () => {
      reportChromeHeight();
      setTimeout(reportChromeHeight, 120);
    });
    setTimeout(() => {
      reportChromeHeight();
      reportThemeBarColor();
      try { window.AndroidLin?.ready(); } catch {}
    }, 0);
  });
})();

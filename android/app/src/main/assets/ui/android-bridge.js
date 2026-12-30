(() => {
  'use strict';

  const listeners = Object.create(null);
  const pendingInvokes = new Map();
  let invokeCounter = 0;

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

  window.__teosReceiveEvent = (channel, jsonStr) => {
    emit(channel, safeParse(jsonStr));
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
    // Delay cleanup slightly so async FileReader in click() completes safely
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

  // Report live #chrome height to Android so native tab WebViews align precisely below toolbar
  let lastReportedChromeH = -1;
  function reportChromeHeight() {
    const chrome = document.getElementById('chrome');
    if (!chrome || !window.AndroidLin || typeof window.AndroidLin.setChromeHeight !== 'function') return;
    const rect = chrome.getBoundingClientRect();
    const h = Math.ceil(rect.height || 112);
    if (h > 0 && h !== lastReportedChromeH) {
      lastReportedChromeH = h;
      window.AndroidLin.setChromeHeight(h);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('android-port');
    reportChromeHeight();
    const chrome = document.getElementById('chrome');
    if (chrome && typeof ResizeObserver === 'function') {
      new ResizeObserver(reportChromeHeight).observe(chrome);
    }
    window.addEventListener('resize', () => {
      reportChromeHeight();
      setTimeout(reportChromeHeight, 120);
    });
    // Sync initial state once renderer listeners are attached
    setTimeout(() => {
      reportChromeHeight();
      try { window.AndroidLin?.ready(); } catch {}
    }, 0);
  });
})();

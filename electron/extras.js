(() => {
  'use strict';

  const CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const two = n => String(n).padStart(2, '0');
  const rubber = (d, max) => (max * d) / (Math.abs(d) + max * 1.4);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function showToast(msg) {
    const t = $('#toast');
    if (t) {
      t.textContent = msg;
      t.classList.remove('hidden');
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => t.classList.add('hidden'), 2400);
    }
  }

  function themeId() { return document.body.dataset.theme || 'blend'; }
  function isGoogleStyle() { return ['material', 'blend', 'fluent', 'windows8-reborn', 'windows8', 'aero'].includes(themeId()); }
  function isRetroTheme() { return ['classic', 'serenity', 'macos9'].includes(themeId()); }

  function syncGlobalOverlay() {
    const anyDlg = $$('dialog').some(d => d.open);
    const menuOpen = $('#themeMenu') && !$('#themeMenu').classList.contains('hidden');
    const panelOpen = $('#panel') && !$('#panel').classList.contains('hidden');
    const crashOpen = $('#crashOverlay') && !$('#crashOverlay').classList.contains('hidden');
    const dlOpen = $('#downloadsPopover') && !$('#downloadsPopover').classList.contains('hidden');
    const mpOpen = $('#mediaPlayerPopover') && !$('#mediaPlayerPopover').classList.contains('hidden');
    const active = anyDlg || menuOpen || panelOpen || crashOpen || dlOpen || mpOpen;
    window.lin?.command?.('overlay-state', { active, topInset: 0 });
  }

  function attachDialogOverlaySync(dlg) {
    dlg.addEventListener('close', () => setTimeout(syncGlobalOverlay, 20));
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  function openExtraDialog(dlg) {
    if (!dlg) return;
    const backdrop = $('#menuBackdrop');
    if ($('#themeMenu') && !$('#themeMenu').classList.contains('hidden') && backdrop) backdrop.click();
    if (!dlg.open) dlg.showModal();
    syncGlobalOverlay();
  }

  /* ===== Shared Spring Class ===== */
  class Spring {
    constructor(x = 0, force = 380, soft = 0.8) {
      this.x = x; this.to = x; this.v = 0;
      this.tune(force, soft);
    }
    tune(force, soft) { this.force = force; this.brake = 2 * soft * Math.sqrt(force); }
    step(dt) {
      if (CALM()) { this.x = this.to; this.v = 0; return; }
      this.v += (this.to - this.x) * this.force * dt;
      this.x += this.v * dt;
      this.v -= this.v * this.brake * dt;
    }
    still(eps = 0.002) { return Math.abs(this.to - this.x) < eps && Math.abs(this.v) < eps * 20; }
    stop() { this.x = this.to; this.v = 0; }
  }

  /* ===== 1. Spring Switches & Sliders (toggle.html) ===== */
  const SWITCH_NUMS = {
    off: [24, 16], on: [24, 24], pressed: [32, 26],
    force: [380, 800], soft: [0.8, 0.6], glass: [1, 0],
    stretch: [0.15, 0], wide: [1.45, 1], track: [60, 52], way: [24, 20]
  };
  const liveSprings = new Set();
  let springRaf = 0, springLast = 0;
  function wakeSpring(obj) {
    liveSprings.add(obj);
    if (!springRaf) {
      springLast = performance.now();
      springRaf = requestAnimationFrame(stepSprings);
    }
  }
  function stepSprings(now) {
    const dt = Math.min(0.04, (now - springLast) / 1000 || 0.016);
    springLast = now;
    for (const o of [...liveSprings]) {
      for (let i = 0; i < 4; i++) o.step(dt / 4);
      if (o.rest()) liveSprings.delete(o);
      o.paint();
    }
    springRaf = liveSprings.size ? requestAnimationFrame(stepSprings) : 0;
  }

  const enhancedSwitches = [];
  function buildSpringSwitch(checkbox, host) {
    if (!checkbox || !host || host.querySelector('.tx-switch')) return null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tx-switch tx-track';
    btn.setAttribute('role', 'switch');
    btn.innerHTML = '<span class="tx-ball"><span class="tx-inside"></span></span>';
    host.appendChild(btn);

    let look = isGoogleStyle() ? 1 : 0;
    const n = () => Object.fromEntries(Object.entries(SWITCH_NUMS).map(([k, v]) => [k, v[look]]));
    const go = new Spring(checkbox.checked ? 1 : 0, n().force, n().soft);
    const size = new Spring(checkbox.checked ? n().on : n().off, 700, n().soft);
    const clear = new Spring(0, 500, 1);
    const wave = new Spring(0, 330, 0.34);
    let held = false, startX = 0, fromGo = 0, moved = false;

    const obj = {
      btn,
      syncTheme() {
        look = isGoogleStyle() ? 1 : 0;
        btn.classList.toggle('tx-google', look === 1);
        const cfg = n();
        go.tune(cfg.force, cfg.soft);
        size.to = checkbox.checked ? cfg.on : cfg.off;
        wakeSpring(obj);
      },
      syncChecked() {
        const target = checkbox.checked ? 1 : 0;
        btn.setAttribute('aria-checked', String(checkbox.checked));
        if (go.to !== target) { go.to = target; wakeSpring(obj); }
      },
      step(dt) {
        const cfg = n();
        if (!held && Math.abs(go.to - go.x) < 0.3) {
          size.to = go.to > 0.5 ? cfg.on : cfg.off;
          clear.to = 0;
        }
        wave.to = cfg.stretch * Math.min(1.2, (Math.abs(go.v) * cfg.way) / 230);
        go.step(dt); size.step(dt); clear.step(dt); wave.step(dt);
      },
      rest() { return !held && go.still() && size.still() && clear.still() && wave.still(); },
      paint() {
        const cfg = n();
        const start = (cfg.track - cfg.way) / 2;
        const e = wave.x;
        btn.style.setProperty('--w', `${size.x * cfg.wide * (1 + e)}px`);
        btn.style.setProperty('--h', `${size.x / (1 + e)}px`);
        btn.style.setProperty('--at', `${start + go.x * cfg.way}px`);
        btn.style.setProperty('--on', String(clamp(go.x)));
        btn.style.setProperty('--clear', String(clamp(clear.x)));
        btn.style.setProperty('--press', String(clamp((size.x - cfg.on) / Math.max(1, cfg.pressed - cfg.on))));
      }
    };

    const commit = next => {
      if (checkbox.checked !== next) {
        checkbox.checked = next;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        navigator.vibrate?.(9);
      }
      go.to = next ? 1 : 0;
      btn.setAttribute('aria-checked', String(next));
      wakeSpring(obj);
    };

    btn.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      held = true; moved = false; startX = e.clientX; fromGo = go.x;
      const cfg = n();
      size.to = cfg.pressed; clear.to = cfg.glass;
      try { btn.setPointerCapture(e.pointerId); } catch {}
      wakeSpring(obj);
    });
    btn.addEventListener('pointermove', e => {
      if (!held) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) { moved = true; go.tune(2400, 1); }
      if (!moved) return;
      const v = fromGo + dx / n().way;
      go.to = clamp(v) + rubber(v - clamp(v), 0.16);
      wakeSpring(obj);
    });
    const up = () => {
      if (!held) return;
      held = false;
      const cfg = n();
      go.tune(cfg.force, cfg.soft);
      commit(moved ? go.x > 0.5 : !checkbox.checked);
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    checkbox.addEventListener('change', () => obj.syncChecked());
    obj.syncTheme();
    obj.syncChecked();
    obj.paint();
    enhancedSwitches.push(obj);
    return obj;
  }

  function enhanceAllSwitches() {
    $$('.switchrow').forEach(row => {
      if (row.classList.contains('tx-enhanced')) return;
      const cb = row.querySelector('input[type="checkbox"]');
      if (!cb) return;
      row.classList.add('tx-enhanced');
      buildSpringSwitch(cb, row);
    });
  }

  function createSpringSlider(initialPct, onValue) {
    const wrap = document.createElement('div');
    wrap.className = 'tx-slider' + (isGoogleStyle() ? ' tx-google' : '');
    wrap.innerHTML = '<div class="tx-track"><span class="tx-ball"><span class="tx-inside"></span></span></div>';
    let value = clamp((initialPct - 50) / 150);
    const go = new Spring(value, 900, 1);
    const edge = new Spring(0, 300, 0.62);
    let held = false, startX = 0, fromV = value, width = 160;
    const fit = () => { width = Math.max(80, wrap.clientWidth || 160); };
    const obj = {
      el: wrap,
      setPct(pct) {
        value = clamp((pct - 50) / 150);
        go.to = value;
        wakeSpring(obj);
      },
      syncTheme() {
        wrap.classList.toggle('tx-google', isGoogleStyle());
        fit(); obj.paint();
      },
      step(dt) { go.step(dt); edge.step(dt); },
      rest() { return !held && go.still() && edge.still(); },
      paint() {
        const len = Math.max(80, wrap.clientWidth || width);
        const way = len - 6;
        const o = isGoogleStyle() ? 0 : edge.x;
        const left = Math.min(o, o * 0.3), right = Math.max(o, o * 0.3);
        wrap.style.setProperty('--left', `${left}px`);
        wrap.style.setProperty('--width', `${len + right - left}px`);
        wrap.style.setProperty('--at', `${3 + go.x * way + o - left}px`);
        wrap.style.setProperty('--press', held ? '1' : '0');
      }
    };
    const updateFromX = x => {
      fit();
      const way = Math.max(40, width - 6);
      const v = fromV + (x - startX) / way;
      value = clamp(v);
      go.to = value;
      edge.to = rubber((v - value) * way, 14);
      onValue(Math.round(50 + value * 150));
      wakeSpring(obj);
    };
    wrap.addEventListener('pointerdown', e => {
      if (e.button) return;
      held = true;
      const rect = wrap.getBoundingClientRect();
      startX = e.clientX - rect.left;
      fromV = clamp((startX - 3) / Math.max(40, rect.width - 6));
      value = fromV; go.to = value;
      onValue(Math.round(50 + value * 150));
      try { wrap.setPointerCapture(e.pointerId); } catch {}
      wakeSpring(obj);
    });
    wrap.addEventListener('pointermove', e => {
      if (!held) return;
      updateFromX(e.clientX - wrap.getBoundingClientRect().left);
    });
    const end = () => { if (!held) return; held = false; edge.to = 0; wakeSpring(obj); };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => { fit(); obj.paint(); }).observe(wrap);
    setTimeout(() => { fit(); obj.paint(); }, 60);
    return obj;
  }

  /* ===== 2. Pixel MD3 Morphing Shape Loader (loading.html) ===== */
  const waveShape = (n, deep) => a => 1 + deep * Math.cos(n * a);
  const cookieShape = n => waveShape(n, 0.5 / n);
  const ovalShape = (w, h) => a => 1 / Math.hypot(Math.cos(a) / w, Math.sin(a) / h);
  const sidesShape = (n, d, r) => a => {
    const s = Math.PI / n, c = (d - r) / Math.cos(s), b = Math.abs(a - Math.round(a / s / 2) * s * 2);
    if (b > Math.atan2(r * Math.sin(s), c + r * Math.cos(s))) return d / Math.cos(s - b);
    return c * Math.cos(b) + Math.sqrt(r * r - (c * Math.sin(b)) ** 2);
  };
  const cardShape = (w, h, r) => a => {
    const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), flat = Math.min(w / Math.max(c, 1e-4), h / Math.max(s, 1e-4));
    if (flat * c <= w - r || flat * s <= h - r) return flat;
    const b = (w - r) * c + (h - r) * s;
    return b + Math.sqrt(Math.max(0, b * b - (w - r) ** 2 - (h - r) ** 2 + r * r));
  };
  const MORPH_SHAPES = [
    waveShape(10, 0.12), cookieShape(9), sidesShape(5, 0.89, 0.34),
    cardShape(1.05, 0.86, 0.86), waveShape(8, 0.08), cookieShape(4), ovalShape(1.19, 0.76)
  ];

  let morphNext = 0;
  function runMorphLoad(photo, delaySec = 1.6) {
    if (photo.dataset.busy === '1') return;
    photo.dataset.busy = '1';
    const cut = photo.querySelector('i');
    const art = photo.querySelector('.tx-photo-art');
    const w = (photo.clientWidth || 160) / 2;
    const h = (photo.clientHeight || 160) / 2;
    const size = Math.min(w, h) * 0.44;
    const whole = cardShape(w, h, 26);
    const done = () => {
      photo.classList.add('ready');
      cut.style.clipPath = 'none';
      art.style.scale = '1';
      photo.style.scale = '1';
      photo.dataset.busy = '0';
    };
    if (CALM()) { setTimeout(done, 150); return; }

    photo.classList.remove('ready');
    let k = morphNext++, t = 0, v = 0, turn = 0, beat = 0, open = false, full = false, last = performance.now();
    const spin = s => a => size * s(a - turn);
    let from = () => 0, to = spin(MORPH_SHAPES[k % MORPH_SHAPES.length]);
    const waitMs = delaySec * (0.75 + 0.55 * Math.random()) * 1000;
    setTimeout(() => {
      photo.classList.add('ready');
      setTimeout(() => {
        const a = from, b = to, nowT = t;
        from = x => a(x) + (b(x) - a(x)) * nowT;
        to = whole;
        t = v = 0; open = true;
      }, 220);
    }, waitMs);

    const frame = now => {
      const dt = Math.min(0.03, (now - last) / 1000) / 4;
      last = now;
      for (let i = 0; i < 4; i++) {
        v += (200 * (1 - t) - 17 * v) * dt;
        t += v * dt;
        turn += (77 + 90 * v) * Math.PI / 180 * dt;
        beat += dt;
      }
      if (open && t >= 1) full = true;
      if (full) {
        cut.style.clipPath = 'none';
        art.style.scale = '1';
        photo.style.scale = String(1 + (t - 1) * 0.25);
      } else {
        const pts = [];
        for (let i = 0; i < 90; i++) {
          const a = (i * Math.PI) / 45;
          const r = from(a) + (to(a) - from(a)) * t;
          pts.push(`${w + r * Math.cos(a)}px ${h + r * Math.sin(a)}px`);
        }
        cut.style.clipPath = `polygon(${pts.join(',')})`;
        art.style.scale = String(open ? 0.75 + 0.25 * t : 0.75);
      }
      if (!open && beat > 0.6) {
        from = to;
        to = spin(MORPH_SHAPES[++k % MORPH_SHAPES.length]);
        t = v = beat = 0;
      }
      if (full && Math.abs(1 - t) < 0.004 && Math.abs(v) < 0.03) done();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  let loaderDlg = null;
  function openTxLoader() {
    if (!loaderDlg) {
      loaderDlg = document.createElement('dialog');
      loaderDlg.className = 'tx-dlg';
      loaderDlg.innerHTML = `
        <div class="tx-dlg-head"><h2>MD3 Загрузка</h2><button type="button" class="tx-dlg-close">×</button></div>
        <div class="tx-dlg-body">
          <div class="tx-loader-grid">
            <button type="button" class="tx-photo" style="--c:#3f86b3"><i><div class="tx-photo-art">🐈</div></i></button>
            <button type="button" class="tx-photo" style="--c:#55702c"><i><div class="tx-photo-art">🌿</div></i></button>
            <button type="button" class="tx-photo" style="--c:#d6a838"><i><div class="tx-photo-art">☀️</div></i></button>
            <button type="button" class="tx-photo" style="--c:#7a6cb4"><i><div class="tx-photo-art">✨</div></i></button>
          </div>
          <button type="button" class="tx-loader-btn" id="txLoaderReplay">Загрузить ещё раз</button>
        </div>
      `;
      document.body.appendChild(loaderDlg);
      attachDialogOverlaySync(loaderDlg);
      loaderDlg.querySelector('.tx-dlg-close').onclick = () => loaderDlg.close();
      loaderDlg.querySelectorAll('.tx-photo').forEach(p => { p.onclick = () => runMorphLoad(p, 1.3); });
      loaderDlg.querySelector('#txLoaderReplay').onclick = () => {
        loaderDlg.querySelectorAll('.tx-photo').forEach((p, i) => setTimeout(() => runMorphLoad(p, 1.4), i * 80));
      };
    }
    openExtraDialog(loaderDlg);
    loaderDlg.querySelectorAll('.tx-photo').forEach((p, i) => setTimeout(() => runMorphLoad(p, 1.2), 60 + i * 80));
  }

  /* ===== 3. Dual Apple / Google Spring Modal (modal.html) ===== */
  let modalDlg = null, modalScrim = null, modalSwitchBtn = null;
  function openTxModal(opts = {}) {
    const title = opts.title || 'Очистить временные данные?';
    const text = opts.text || 'Это демо модального окна с живым переходом между стилями Apple и Google.';
    if (!modalDlg) {
      modalScrim = document.createElement('div');
      modalScrim.className = 'tx-modal-scrim';
      modalDlg = document.createElement('dialog');
      modalDlg.className = 'tx-modal';
      modalDlg.innerHTML = `
        <div class="tx-face tx-apple">
          <h2 id="txMaTitle"></h2><p id="txMaText"></p>
          <div class="tx-acts"><button type="button" class="tx-no">Отмена</button><button type="button" class="tx-yes">Готово</button></div>
        </div>
        <div class="tx-face tx-google-face">
          <svg viewBox="0 -960 960 960"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360Z"/></svg>
          <h2 id="txMgTitle"></h2><p id="txMgText"></p>
          <div class="tx-acts"><button type="button" class="tx-no">Отмена</button><button type="button" class="tx-yes">Готово</button></div>
        </div>
      `;
      modalSwitchBtn = document.createElement('button');
      modalSwitchBtn.type = 'button';
      modalSwitchBtn.className = 'tx-modal-switch';
      modalSwitchBtn.hidden = true;
      document.body.append(modalScrim, modalDlg, modalSwitchBtn);
    }

    let isGoogle = /Android/.test(navigator.userAgent) || isGoogleStyle();
    const look = new Spring(isGoogle ? 1 : 0, 260, 0.78);
    const appleEl = modalDlg.querySelector('.tx-apple');
    const googleEl = modalDlg.querySelector('.tx-google-face');
    modalDlg.querySelector('#txMaTitle').textContent = title;
    modalDlg.querySelector('#txMgTitle').textContent = title;
    modalDlg.querySelector('#txMaText').textContent = text;
    modalDlg.querySelector('#txMgText').textContent = text;
    modalDlg.querySelectorAll('.tx-yes').forEach(b => { b.textContent = opts.confirmLabel || 'Удалить'; });

    const draw = () => {
      const g = clamp(look.x);
      modalDlg.style.setProperty('--tx-g', String(g));
      const W = Math.min(mix(300, 316, g), window.innerWidth - 28);
      modalDlg.style.setProperty('--tx-w', `${W}px`);
      const H = Math.max(150, mix(appleEl.offsetHeight || 168, googleEl.offsetHeight || 228, g));
      Object.assign(modalDlg.style, {
        left: `${(window.innerWidth - W) / 2}px`,
        top: `${(window.innerHeight - H) / 2}px`,
        width: `${W}px`,
        height: `${H}px`,
        borderRadius: `${mix(36, 28, g)}px`
      });
      appleEl.style.opacity = String(clamp(1 - g * 1.25));
      googleEl.style.opacity = String(clamp(g * 1.25 - 0.25));
      appleEl.inert = g > 0.5;
      googleEl.inert = g <= 0.5;
      modalSwitchBtn.textContent = isGoogle ? 'Показать как у Apple' : 'Показать как у Google';
    };

    let raf = 0, last = performance.now();
    const tick = now => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      look.step(dt); draw();
      if (modalDlg.open && !look.still()) raf = requestAnimationFrame(tick);
      else raf = 0;
    };

    const closeModal = yes => {
      cancelAnimationFrame(raf);
      modalSwitchBtn.hidden = true;
      modalScrim.animate([{ opacity: isGoogle ? 0.34 : 0.22 }, { opacity: 0 }], { duration: CALM() ? 0 : 120, fill: 'both' });
      const anim = modalDlg.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.95 }], { duration: CALM() ? 0 : 120, fill: 'both' });
      anim.onfinish = () => {
        if (modalDlg.open) modalDlg.close();
        syncGlobalOverlay();
        if (yes) { opts.onConfirm?.(); showToast('Подтверждено ✓'); }
      };
    };

    modalSwitchBtn.onclick = () => {
      isGoogle = !isGoogle;
      look.to = isGoogle ? 1 : 0;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    modalDlg.querySelectorAll('.tx-no').forEach(b => { b.onclick = () => closeModal(false); });
    modalDlg.querySelectorAll('.tx-yes').forEach(b => { b.onclick = () => closeModal(true); });
    modalDlg.oncancel = e => { e.preventDefault(); closeModal(false); };
    modalDlg.onclick = e => { if (e.target === modalDlg) closeModal(false); };

    openExtraDialog(modalDlg);
    modalSwitchBtn.hidden = false;
    draw();
    modalScrim.animate([{ opacity: 0 }, { opacity: isGoogle ? 0.34 : 0.22 }], { duration: CALM() ? 0 : 160, fill: 'both' });
    modalDlg.animate([{ opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1 }], { duration: CALM() ? 0 : 240, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'both' });
  }

  /* ===== 4. Apple Notes To-Do (todo.html) ===== */
  let todoDlg = null;
  function glide(list, change) {
    const rows = [...list.children], was = rows.map(r => r.offsetTop);
    change();
    if (CALM()) return;
    rows.forEach((row, i) => {
      const back = was[i] - row.offsetTop;
      if (back && row.isConnected) {
        row.animate([{ transform: `translateY(${back}px)` }, { transform: 'none' }], { duration: 300, easing: 'ease', composite: 'add' });
      }
    });
  }
  function openTxTodo() {
    if (!todoDlg) {
      todoDlg = document.createElement('dialog');
      todoDlg.className = 'tx-dlg';
      todoDlg.innerHTML = `
        <div class="tx-dlg-head"><h2>Задачи</h2><button type="button" class="tx-dlg-close">×</button></div>
        <div class="tx-dlg-body">
          <ul class="tx-todo" id="txTodoList"></ul>
          <div class="tx-todo-actions">
            <button type="button" class="tx-todo-add" id="txTodoAdd">＋ Добавить дело</button>
            <button type="button" class="tx-todo-clear" id="txTodoClear">Очистить готовые</button>
          </div>
        </div>
      `;
      document.body.appendChild(todoDlg);
      attachDialogOverlaySync(todoDlg);
      todoDlg.querySelector('.tx-dlg-close').onclick = () => todoDlg.close();
      const list = todoDlg.querySelector('#txTodoList');
      const ready = row => row.querySelector('[type="checkbox"]')?.checked;
      const save = () => {
        const items = [...list.children].map(r => [r.textContent.trim(), !!ready(r)]).filter(x => x[0]);
        try { localStorage.setItem('teos-todo-v1', JSON.stringify(items)); } catch {}
      };
      const mkRow = (text, done) => {
        const li = document.createElement('li');
        const lb = document.createElement('label');
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = !!done;
        lb.append(cb, text);
        li.appendChild(lb);
        return li;
      };
      let initial = [['Проверить TeOS Browser', false], ['Попробовать iOS 26 Liquid Glass', false], ['Портировать на Android', true]];
      try { const kept = JSON.parse(localStorage.getItem('teos-todo-v1')); if (Array.isArray(kept) && kept.length) initial = kept; } catch {}
      list.replaceChildren(...initial.map(([t, d]) => mkRow(t, d)));

      list.addEventListener('change', e => {
        if (e.target.type !== 'checkbox') return;
        const row = e.target.closest('li'), rows = [...list.children], here = rows.indexOf(row);
        glide(list, () => {
          row.before(...rows.filter((r, i) => i > here && !ready(r)));
          row.after(...rows.filter((r, i) => i < here && ready(r)));
        });
        save();
      });

      todoDlg.querySelector('#txTodoAdd').onclick = () => {
        const field = Object.assign(document.createElement('input'), { type: 'text', placeholder: 'Новое дело…', autocomplete: 'off' });
        const row = mkRow(field, false);
        const firstDone = [...list.children].find(ready);
        glide(list, () => (firstDone ? firstDone.before(row) : list.append(row)));
        field.focus();
        field.onblur = () => {
          field.onblur = null;
          const text = field.value.trim();
          if (text) field.replaceWith(text);
          else glide(list, () => row.remove());
          save();
        };
        field.onkeydown = e => {
          if (e.key === 'Escape') { field.value = ''; field.blur(); }
          if (e.key === 'Enter') { field.blur(); }
        };
      };
      todoDlg.querySelector('#txTodoClear').onclick = () => {
        glide(list, () => [...list.children].filter(ready).forEach(r => r.remove()));
        save();
      };
    }
    openExtraDialog(todoDlg);
  }

  /* ===== 5. Time Picker — iPhone 3D Wheel & Android Clock Dial (time.html) ===== */
  let timeDlg = null;
  let audioCtx = null;
  function clickSound(freq = 1800) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
      const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.008);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + 0.008);
      navigator.vibrate?.(8);
    } catch {}
  }

  function openTxTime() {
    if (!timeDlg) {
      timeDlg = document.createElement('dialog');
      timeDlg.className = 'tx-dlg';
      const now = new Date();
      let curH = now.getHours(), curM = Math.floor(now.getMinutes() / 5) * 5;
      timeDlg.innerHTML = `
        <div class="tx-dlg-head"><h2>Выбор времени</h2><button type="button" class="tx-dlg-close">×</button></div>
        <div class="tx-dlg-body">
          <div class="tx-time-modes">
            <button type="button" data-tm="wheel" class="active">iPhone (барабан)</button>
            <button type="button" data-tm="clock">Android (циферблат)</button>
          </div>
          <div class="tx-time-display" id="txTimeOut">${two(curH)}:${two(curM)}</div>
          <div id="txWheelPane">
            <div class="tx-wheels">
              <div class="tx-wheel" data-max="24" data-step="1" id="txWh"><div class="tx-drum"></div><div class="tx-window"><div class="tx-drum"></div></div></div>
              <div class="tx-wheel" data-max="60" data-step="5" id="txWm"><div class="tx-drum"></div><div class="tx-window"><div class="tx-drum"></div></div></div>
            </div>
          </div>
          <div id="txClockPane" hidden>
            <div class="tx-clock-wrap">
              <div class="tx-clock-fields">
                <button type="button" id="txClkH" aria-pressed="true">${two(curH)}</button><span>:</span>
                <button type="button" id="txClkM" aria-pressed="false">${two(curM)}</button>
              </div>
              <div class="tx-clock" id="txClock" data-show="hours"><div class="tx-dial"></div><div class="tx-hand"></div><div class="tx-dial tx-blue"></div></div>
            </div>
          </div>
          <button type="button" class="tx-time-set" id="txTimeSet">Поставить напоминание</button>
        </div>
      `;
      document.body.appendChild(timeDlg);
      attachDialogOverlaySync(timeDlg);
      timeDlg.querySelector('.tx-dlg-close').onclick = () => timeDlg.close();

      const out = timeDlg.querySelector('#txTimeOut');
      const clkH = timeDlg.querySelector('#txClkH');
      const clkM = timeDlg.querySelector('#txClkM');
      const updateReadout = () => {
        out.textContent = `${two(curH)}:${two(curM)}`;
        clkH.textContent = two(curH);
        clkM.textContent = two(curM);
      };

      // Mode switch
      timeDlg.querySelectorAll('[data-tm]').forEach(btn => {
        btn.onclick = () => {
          timeDlg.querySelectorAll('[data-tm]').forEach(b => b.classList.toggle('active', b === btn));
          timeDlg.querySelector('#txWheelPane').hidden = btn.dataset.tm !== 'wheel';
          timeDlg.querySelector('#txClockPane').hidden = btn.dataset.tm !== 'clock';
        };
      });

      // Build 3D wheels
      const initWheel = (el, max, step, startVal, onChange) => {
        const count = max / step, SEEN = 11;
        let x = startVal / step, to = x, held = false, was = Math.round(x), finger = null, raf = 0, last = 0;
        const drums = [...el.querySelectorAll('.tx-drum')].map(d => Array.from({ length: SEEN }, () => d.appendChild(document.createElement('b'))));
        const val = () => ((Math.round(x) % count) + count) % count * step;
        const paint = () => drums.forEach(dr => dr.forEach((b, i) => {
          const n = i + SEEN * Math.round((x - i) / SEEN);
          if (b.n !== n) { b.n = n; b.textContent = two(((n % count) + count) % count * step); }
          b.style.setProperty('--turn', `${(x - n) * 22}deg`);
        }));
        const stepLoop = now => {
          const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
          if (!held) x += (to - x) / 0.14 * dt;
          const cur = Math.round(x);
          if (cur !== was) { was = cur; clickSound(1800); onChange(val()); }
          paint();
          if (held || Math.abs(to - x) > 0.002) raf = requestAnimationFrame(stepLoop);
          else { x = to; paint(); raf = 0; }
        };
        const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(stepLoop); } };
        el.addEventListener('pointerdown', e => {
          held = true; finger = { y: e.clientY, from: x }; to = x;
          try { el.setPointerCapture(e.pointerId); } catch {} wake();
        });
        el.addEventListener('pointermove', e => {
          if (!held || !finger) return;
          x = to = finger.from + (finger.y - e.clientY) / 32;
        });
        const end = () => { if (!held) return; held = false; to = Math.round(x); finger = null; wake(); };
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
        el.addEventListener('wheel', e => { e.preventDefault(); to = Math.round(to) + Math.sign(e.deltaY); wake(); }, { passive: false });
        paint();
      };
      initWheel(timeDlg.querySelector('#txWh'), 24, 1, curH, v => { curH = v; updateReadout(); });
      initWheel(timeDlg.querySelector('#txWm'), 60, 5, curM, v => { curM = v; updateReadout(); });

      // Build Android Clock dial
      const clockEl = timeDlg.querySelector('#txClock');
      clockEl.querySelectorAll('.tx-dial').forEach(d => {
        for (let i = 0; i < 12; i++) {
          for (const [cls, txt] of [['m', two(i * 5)], ['h', i ? String(i) : '00'], ['h near', String(i + 12)]]) {
            const b = d.appendChild(document.createElement('b'));
            b.className = cls; b.textContent = txt; b.style.setProperty('--turn', `${i * 30 - 90}deg`);
          }
        }
      });
      let showMode = 'hours';
      const go = new Spring((curH % 12) * 5, 380, 0.8), far = new Spring(curH > 11 ? 69 : 101, 380, 0.8);
      const clockObj = {
        step(dt) { go.step(dt); far.step(dt); },
        rest() { return !heldClk && go.still() && far.still(); },
        paint() {
          const a = (go.x / 30) * Math.PI;
          clockEl.style.setProperty('--x', `${128 + Math.sin(a) * far.x}px`);
          clockEl.style.setProperty('--y', `${128 - Math.cos(a) * far.x}px`);
          clockEl.style.setProperty('--angle', `${go.x * 6}deg`);
          clockEl.style.setProperty('--far', `${far.x}px`);
        }
      };
      let heldClk = false;
      const setMode = m => {
        showMode = m; clockEl.dataset.show = m;
        clkH.setAttribute('aria-pressed', String(m === 'hours'));
        clkM.setAttribute('aria-pressed', String(m === 'minutes'));
        const place = m === 'hours' ? (curH % 12) * 5 : curM;
        go.to = place + Math.round((go.x - place) / 60) * 60;
        far.to = m === 'hours' && curH > 11 ? 69 : 101;
        wakeSpring(clockObj);
      };
      const pointClk = e => {
        const r = clockEl.getBoundingClientRect();
        const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        const turn = (Math.atan2(dx, -dy) / Math.PI) * 30;
        const dist = Math.hypot(dx, dy);
        go.to = turn + Math.round((go.x - turn) / 60) * 60;
        if (showMode === 'hours') {
          far.to = dist < 85 ? 69 : 101;
          curH = (Math.round(go.to / 5) % 12 + 12) % 12 + (dist < 85 ? 12 : 0);
        } else {
          curM = (Math.round(go.to) % 60 + 60) % 60;
        }
        updateReadout(); wakeSpring(clockObj);
      };
      clkH.onclick = () => setMode('hours');
      clkM.onclick = () => setMode('minutes');
      clockEl.addEventListener('pointerdown', e => { heldClk = true; go.tune(2200, 1); pointClk(e); try { clockEl.setPointerCapture(e.pointerId); } catch {} });
      clockEl.addEventListener('pointermove', e => { if (heldClk) pointClk(e); });
      const endClk = () => {
        if (!heldClk) return;
        heldClk = false; go.tune(380, 0.8);
        const by = showMode === 'hours' ? 5 : 1;
        go.to = Math.round(go.to / by) * by;
        clickSound(1400); wakeSpring(clockObj);
        if (showMode === 'hours') setTimeout(() => setMode('minutes'), 260);
      };
      clockEl.addEventListener('pointerup', endClk);
      clockEl.addEventListener('pointercancel', endClk);
      clockObj.paint();

      timeDlg.querySelector('#txTimeSet').onclick = () => {
        const label = `${two(curH)}:${two(curM)}`;
        showToast(`Напоминание установлено на ${label} ⏰`);
        timeDlg.close();
      };
    }
    openExtraDialog(timeDlg);
  }

  /* ===== 6. Lumo Frosted Blur Sign-In Dialog (login.html) ===== */
  let loginDlg = null;
  function openTxLogin() {
    if (!loginDlg) {
      loginDlg = document.createElement('dialog');
      loginDlg.className = 'tx-login';
      loginDlg.innerHTML = `
        <div class="tx-login-scrim"></div>
        <div class="tx-login-col">
          <section data-lview="main">
            <h2 class="tx-rise">Вход в TeOS</h2>
            <p class="tx-dim tx-rise">Быстрый локальный вход с размытием фона.</p>
            <div class="tx-ways">
              <button type="button" class="tx-way apple tx-rise" data-lway="apple"> Вход с Apple</button>
              <button type="button" class="tx-way google tx-rise" data-lway="google">G Вход через Google</button>
            </div>
            <button type="button" class="tx-mail-btn tx-rise" data-lway="mail">✉ Вход по почте</button>
            <label class="tx-agree tx-rise"><input type="checkbox" id="txLAgree"><span>Я принимаю условия использования и политику конфиденциальности</span></label>
          </section>
          <section data-lview="mail" hidden>
            <div class="tx-login-bar tx-rise"><button type="button" class="tx-back-btn" data-lgo="main">‹</button><h2>По почте</h2></div>
            <input class="tx-field tx-rise" id="txLMail" type="email" inputmode="email" placeholder="name@example.com">
            <p class="tx-dim tx-rise" id="txLMailHint">Пришлём код из шести цифр. Пароль не нужен.</p>
            <button type="button" class="tx-go tx-rise" id="txLSend">Получить код</button>
          </section>
          <section data-lview="code" hidden>
            <div class="tx-login-bar tx-rise"><button type="button" class="tx-back-btn" data-lgo="mail">‹</button><h2>Введите код</h2></div>
            <p class="tx-dim tx-rise">Демо: подойдёт любой 6-значный код для <b id="txLSentTo"></b></p>
            <div class="tx-code tx-rise"><i></i><i></i><i></i><i></i><i></i><i></i><input id="txLCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>
            <button type="button" class="tx-again tx-rise" id="txLAgain" disabled>Отправить снова через 30 с</button>
          </section>
        </div>
        <button type="button" class="tx-login-x" aria-label="Закрыть">×</button>
      `;
      document.body.appendChild(loginDlg);
      const views = [...loginDlg.querySelectorAll('[data-lview]')];
      const agree = loginDlg.querySelector('#txLAgree');
      const mail = loginDlg.querySelector('#txLMail');
      const code = loginDlg.querySelector('#txLCode');
      const cells = [...loginDlg.querySelectorAll('.tx-code i')];
      let timer = 0;

      const stagger = v => [...v.querySelectorAll('.tx-rise')].forEach((el, i) => { el.style.transitionDelay = `${70 + i * 45}ms`; });
      const showView = name => {
        const cur = views.find(v => !v.hidden);
        const nxt = views.find(v => v.dataset.lview === name);
        if (!nxt || cur === nxt) return;
        cur?.classList.add('leaving');
        setTimeout(() => {
          if (cur) { cur.hidden = true; cur.classList.remove('leaving', 'shown'); }
          nxt.hidden = false; stagger(nxt); nxt.offsetWidth; nxt.classList.add('shown');
          if (name === 'mail') mail.focus();
          if (name === 'code') code.focus();
        }, CALM() ? 0 : 180);
      };
      const closeLogin = () => {
        clearInterval(timer);
        loginDlg.classList.add('off'); loginDlg.classList.remove('on');
        setTimeout(() => {
          loginDlg.close(); loginDlg.classList.remove('off');
          views.forEach(v => v.classList.remove('shown'));
          syncGlobalOverlay();
        }, CALM() ? 0 : 320);
      };
      const finishLogin = label => {
        try { localStorage.setItem('teos-lumo-user', JSON.stringify({ way: label, at: Date.now() })); } catch {}
        showToast(`Вы вошли через ${label} ✓`);
        closeLogin();
      };
      const startCountdown = () => {
        let left = 30; const b = loginDlg.querySelector('#txLAgain'); clearInterval(timer);
        const tick = () => { b.disabled = left > 0; b.textContent = left > 0 ? `Отправить снова через ${left} с` : 'Отправить снова'; if (left-- <= 0) clearInterval(timer); };
        tick(); timer = setInterval(tick, 1000);
      };
      const paintCode = () => {
        const focused = document.activeElement === code;
        cells.forEach((c, i) => {
          const d = code.value[i] || '';
          if (c.dataset.d !== d) { c.dataset.d = d; c.innerHTML = d ? `<b>${d}</b>` : ''; }
          c.classList.toggle('at', focused && i === Math.min(code.value.length, 5));
        });
      };

      loginDlg.querySelector('.tx-login-x').onclick = closeLogin;
      loginDlg.oncancel = e => { e.preventDefault(); closeLogin(); };
      loginDlg.addEventListener('click', e => { if (e.target === loginDlg || e.target.classList.contains('tx-login-scrim')) closeLogin(); });
      loginDlg.querySelectorAll('[data-lgo]').forEach(b => { b.onclick = () => showView(b.dataset.lgo); });
      loginDlg.querySelectorAll('[data-lway]').forEach(b => {
        b.onclick = () => {
          if (!agree.checked) {
            const row = loginDlg.querySelector('.tx-agree');
            row.classList.remove('nudge'); row.offsetWidth; row.classList.add('nudge');
            return;
          }
          if (b.dataset.lway === 'mail') showView('mail');
          else finishLogin(b.dataset.lway === 'apple' ? 'Apple' : 'Google');
        };
      });
      loginDlg.querySelector('#txLSend').onclick = () => {
        const v = mail.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
          mail.classList.remove('bad'); mail.offsetWidth; mail.classList.add('bad');
          return;
        }
        loginDlg.querySelector('#txLSentTo').textContent = v;
        code.value = ''; paintCode(); startCountdown(); showView('code');
      };
      code.addEventListener('input', () => {
        code.value = code.value.replace(/\D/g, '').slice(0, 6);
        paintCode();
        if (code.value.length === 6) setTimeout(() => finishLogin(mail.value.trim()), 260);
      });
      ['focus', 'blur', 'click', 'keyup'].forEach(ev => code.addEventListener(ev, paintCode));
      loginDlg.querySelector('#txLAgain').onclick = () => { startCountdown(); showToast('Код отправлен повторно'); };
    }
    const views = [...loginDlg.querySelectorAll('[data-lview]')];
    views.forEach((v, i) => { v.hidden = i !== 0; v.classList.remove('shown', 'leaving'); });
    [...views[0].querySelectorAll('.tx-rise')].forEach((el, i) => { el.style.transitionDelay = `${80 + i * 45}ms`; });
    loginDlg.classList.remove('on', 'off');
    openExtraDialog(loginDlg);
    requestAnimationFrame(() => requestAnimationFrame(() => { loginDlg.classList.add('on'); views[0].classList.add('shown'); }));
  }

  /* ===== 7. Say-Yes Mini-App (say-yes.html) ===== */
  let syDlg = null, syNight = null, sySkyRaf = 0;
  function openTxSayYes() {
    const SKIES = {
      snow: { back: 'linear-gradient(#0b1738,#21407f)', draw(c, w, h, t) {
        for (let i = 0; i < 64; i++) {
          const r = 1.5 + (i % 4) * 1.4;
          const x = ((i * 73.1 + Math.sin(t * 0.9 + i) * 18) % w + w) % w;
          const y = ((i * 41.7 + t * (45 + (i % 5) * 18)) % (h + 20)) - 10;
          c.globalAlpha = 0.72; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        }
      }},
      salute: { back: 'linear-gradient(#060918,#161d4c 70%,#3a2c66)', draw(c, w, h, t) {
        const colors = ['#ffc861', '#ff6f5e', '#7fb8ff', '#ff8fb0', '#fff'];
        for (let k = 0; k < 4; k++) {
          const age = (t * 0.9 + k * 0.7) % 2.4;
          const cx = w * (0.2 + 0.2 * k), cy = h * (0.2 + (k % 2) * 0.16);
          const fade = Math.max(0, 1 - age / 2.2);
          c.fillStyle = colors[k % colors.length]; c.globalAlpha = fade;
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2, rad = age * 95;
            c.beginPath(); c.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad + age * age * 28, 2.4, 0, Math.PI * 2); c.fill();
          }
        }
      }},
      hearts: { back: 'linear-gradient(#4d1240,#b8335f 58%,#ff8a74)', draw(c, w, h, t) {
        c.fillStyle = '#ffb4c4';
        for (let i = 0; i < 26; i++) {
          const x = ((i * 61.3 + Math.sin(t + i) * 14) % w + w) % w;
          const y = h - ((i * 49.7 + t * (40 + (i % 4) * 16)) % (h + 40));
          c.globalAlpha = 0.7; c.font = `${14 + (i % 3) * 8}px sans-serif`; c.fillText('❤', x, y);
        }
      }},
      confetti: { back: 'linear-gradient(#fff 20%,#ffe0e8)', ink: '#1d1d1f', draw(c, w, h, t) {
        const pal = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#0a84ff', '#af52de'];
        for (let i = 0; i < 65; i++) {
          const x = ((i * 53.7 + Math.sin(t * 2 + i) * 12) % w + w) % w;
          const y = ((i * 37.3 + t * (70 + (i % 4) * 20)) % (h + 20)) - 10;
          c.globalAlpha = 0.9; c.fillStyle = pal[i % pal.length];
          c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.fillRect(-4, -6, 8, 12); c.restore();
        }
      }}
    };

    if (!syDlg) {
      syDlg = document.createElement('dialog');
      syDlg.className = 'tx-dlg tx-sayyes-dlg';
      syDlg.innerHTML = `
        <div class="tx-dlg-head"><h2>Скажи «Да»</h2><button type="button" class="tx-dlg-close">×</button></div>
        <div class="tx-dlg-body">
          <div class="tx-sy-skies">
            <button type="button" data-sky="snow" class="active">❄ Снег</button>
            <button type="button" data-sky="salute">🎆 Салют</button>
            <button type="button" data-sky="hearts">❤ Сердца</button>
            <button type="button" data-sky="confetti">🎉 Конфетти</button>
          </div>
          <div class="tx-sy-stage" id="txSyStage">
            <textarea class="tx-sy-who" rows="1" id="txSyWho" placeholder="Ваше имя">TeOS</textarea>
            <textarea class="tx-sy-q" rows="2" id="txSyQ">Поставим 5/5 этому браузеру?</textarea>
            <div class="tx-sy-pair">
              <button type="button" class="tx-sy-btn tx-sy-yes" id="txSyYes">Да</button>
              <button type="button" class="tx-sy-btn tx-sy-no" id="txSyNo"><span>Нет</span><span>Да</span></button>
            </div>
          </div>
        </div>
      `;
      syNight = document.createElement('section');
      syNight.className = 'tx-sy-night';
      syNight.hidden = true;
      syNight.innerHTML = '<canvas></canvas><h2 id="txSyNTitle">Договорились!</h2><p id="txSyNText">Кнопка «Нет» всё равно бы сдалась 😉</p><button type="button" class="tx-sy-btn tx-sy-yes" id="txSyBack">Назад</button>';
      document.body.append(syDlg, syNight);
      attachDialogOverlaySync(syDlg);
      syDlg.querySelector('.tx-dlg-close').onclick = () => syDlg.close();

      let skyKey = 'snow', tries = 5, x = 0, y = 0;
      const stage = syDlg.querySelector('#txSyStage');
      const noBtn = syDlg.querySelector('#txSyNo');
      const resetNo = () => {
        tries = 5; x = 0; y = 0;
        noBtn.style.transform = ''; noBtn.classList.remove('turned', 'afraid');
      };
      syDlg.querySelectorAll('[data-sky]').forEach(b => {
        b.onclick = () => {
          skyKey = b.dataset.sky;
          syDlg.querySelectorAll('[data-sky]').forEach(x => x.classList.toggle('active', x === b));
          resetNo();
        };
      });
      const dodge = () => {
        if (tries <= 0) return;
        const maxX = Math.max(40, stage.clientWidth - noBtn.offsetWidth - 30);
        const maxY = Math.max(40, stage.clientHeight - noBtn.offsetHeight - 30);
        const nx = (Math.random() - 0.5) * maxX * 0.85;
        const ny = (Math.random() - 0.5) * maxY * 0.7;
        x = nx; y = ny;
        noBtn.style.transition = 'transform .26s cubic-bezier(.3,1.4,.5,1)';
        noBtn.style.transform = `translate(${x}px, ${y}px)`;
        tries--;
        if (tries === 0) {
          noBtn.classList.add('afraid');
          setTimeout(() => { noBtn.classList.remove('afraid'); noBtn.classList.add('turned'); }, 650);
        }
      };
      noBtn.addEventListener('pointerdown', e => {
        if (noBtn.classList.contains('turned')) return;
        e.preventDefault(); dodge();
      });
      noBtn.addEventListener('click', () => {
        if (noBtn.classList.contains('turned')) openNight();
      });
      const openNight = () => {
        const sky = SKIES[skyKey];
        syNight.style.background = sky.back;
        syNight.style.color = sky.ink || '#fff';
        syNight.hidden = false;
        const cv = syNight.querySelector('canvas');
        const t0 = performance.now();
        const drawSky = now => {
          if (syNight.hidden) return;
          const w = window.innerWidth, h = window.innerHeight;
          if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
          const ctx = cv.getContext('2d');
          ctx.clearRect(0, 0, w, h);
          sky.draw(ctx, w, h, (now - t0) / 1000);
          sySkyRaf = requestAnimationFrame(drawSky);
        };
        sySkyRaf = requestAnimationFrame(drawSky);
      };
      syDlg.querySelector('#txSyYes').onclick = openNight;
      syNight.querySelector('#txSyBack').onclick = () => {
        syNight.hidden = true;
        cancelAnimationFrame(sySkyRaf);
        resetNo();
      };
    }
    openExtraDialog(syDlg);
  }

  /* ===== 8. iOS Scroll-Snap Glass Bottom Sheet (sheet.html) ===== */
  let sheetDlg = null, sheetZoomSlider = null;
  function openTxSheet() {
    if (!sheetDlg) {
      sheetDlg = document.createElement('dialog');
      sheetDlg.className = 'tx-sheet';
      sheetDlg.innerHTML = `
        <div class="tx-sheet-track">
          <i style="--at:0px"></i>
          <div class="tx-sheet-card">
            <button type="button" class="tx-sheet-grip" aria-label="Закрыть"></button>
            <div class="tx-sheet-inside">
              <h2 style="margin:0 0 6px;font-size:24px;font-weight:700;">TeOS Виджеты</h2>
              <p style="margin:0 0 12px;font-size:13.5px;opacity:.68;">Все 10 встроенных модулей в одной стеклянной шторке</p>
              <div class="tx-zoom-row">
                <span style="font-size:13.5px;font-weight:600;">Масштаб</span>
                <div id="txSheetZoomHost" style="flex:1;display:flex;"></div>
                <output id="txSheetZoomOut">100%</output>
              </div>
              <div class="tx-sheet-grid">
                <button type="button" class="tx-sheet-tile" data-tx-open="todo"><em>☑</em><span>Задачи</span><small>Apple Notes FLIP</small></button>
                <button type="button" class="tx-sheet-tile" data-tx-open="time"><em>⏰</em><span>Время</span><small>Барабан + циферблат</small></button>
                <button type="button" class="tx-sheet-tile" data-tx-open="login"><em>👤</em><span>Вход Lumo</span><small>Blur + 6-значный код</small></button>
                <button type="button" class="tx-sheet-tile" data-tx-open="modal"><em>🪟</em><span>Модалка</span><small>Apple ↔ Google</small></button>
                <button type="button" class="tx-sheet-tile" data-tx-open="loader"><em>🍪</em><span>Загрузка MD3</span><small>7 морфинг-фигур</small></button>
                <button type="button" class="tx-sheet-tile" data-tx-open="say-yes"><em>🎉</em><span>Скажи «Да»</span><small>Убегающая «Нет»</small></button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(sheetDlg);
      const track = sheetDlg.querySelector('.tx-sheet-track');
      const card = sheetDlg.querySelector('.tx-sheet-card');
      const full = () => Math.max(1, track.scrollHeight - track.clientHeight);
      let seen = false;
      const updateOpen = () => {
        const y = track.scrollTop;
        const pct = clamp(y / Math.max(1, card.offsetTop));
        sheetDlg.style.setProperty('--open', String(pct));
        sheetDlg.classList.toggle('up', y > full() - 2);
        if (y > 8) seen = true;
        if (seen && y < 1 && sheetDlg.open) { seen = false; sheetDlg.close(); }
      };
      track.addEventListener('scroll', updateOpen);
      const shut = () => { seen = true; track.scrollTo({ top: 0, behavior: CALM() ? 'instant' : 'smooth' }); };
      sheetDlg.querySelector('.tx-sheet-grip').onclick = shut;
      track.addEventListener('click', e => { if (e.target === track) shut(); });
      sheetDlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
      sheetDlg.addEventListener('close', () => setTimeout(syncGlobalOverlay, 20));

      let lastSentZoom = 100;
      sheetZoomSlider = createSpringSlider(100, pct => {
        sheetDlg.querySelector('#txSheetZoomOut').textContent = `${pct}%`;
        const snapped = Math.round(pct / 10) * 10;
        if (snapped === lastSentZoom) return;
        lastSentZoom = snapped;
        window.lin?.command?.('zoom-reset');
        const steps = Math.round((snapped - 100) / 10);
        for (let i = 0; i < Math.abs(steps); i++) {
          window.lin?.command?.(steps > 0 ? 'zoom-in' : 'zoom-out');
        }
      });
      sheetDlg.querySelector('#txSheetZoomHost').appendChild(sheetZoomSlider.el);

      sheetDlg.querySelectorAll('[data-tx-open]').forEach(btn => {
        btn.onclick = () => {
          const target = btn.dataset.txOpen;
          sheetDlg.close();
          setTimeout(() => dispatchExtra(target), 60);
        };
      });
      sheetDlg._open = () => {
        seen = false;
        openExtraDialog(sheetDlg);
        sheetZoomSlider?.syncTheme();
        track.scrollTop = 0;
        updateOpen();
        requestAnimationFrame(() => track.scrollTo({ top: full(), behavior: CALM() ? 'instant' : 'smooth' }));
      };
    }
    sheetDlg._open();
  }

  /* ===== 9. Pixel MD3 FAB Menu on Start Page (menu.html) ===== */
  function buildStartFab() {
    if ($('#txFabWrap')) return;
    const wrap = document.createElement('div');
    wrap.id = 'txFabWrap';
    wrap.className = 'tx-fab-wrap';
    const items = [
      { id: 'say-yes', icon: '🎉', label: 'Скажи «Да»' },
      { id: 'loader', icon: '🍪', label: 'Загрузка MD3' },
      { id: 'modal', icon: '🪟', label: 'Модалка' },
      { id: 'login', icon: '👤', label: 'Вход Lumo' },
      { id: 'time', icon: '⏰', label: 'Время' },
      { id: 'todo', icon: '☑', label: 'Задачи' },
      { id: 'sheet', icon: '▤', label: 'Шторка' }
    ];
    wrap.innerHTML = items.map(it => `<button type="button" class="tx-fab-item" data-tx-fab="${it.id}"><span>${it.icon} ${it.label}</span></button>`).join('') +
      '<button type="button" class="tx-fab-plus" aria-label="Меню виджетов" aria-expanded="false">' +
      '<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>' +
      '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button>';
    document.body.appendChild(wrap);

    const plus = wrap.querySelector('.tx-fab-plus');
    const itemEls = [...wrap.querySelectorAll('.tx-fab-item')].map(el => ({ el, w: new Spring(0, 28.3, 0.6), a: new Spring(0, 61.6, 1) }));
    const t = new Spring(0, 28.3, 0.6);
    const count = new Spring(0, 28.3, 1);

    const fabObj = {
      open: false,
      turn(on) {
        this.open = on;
        t.to = on ? 1 : 0;
        count.to = on ? itemEls.length : 0;
        wrap.classList.toggle('open', on);
        plus.setAttribute('aria-expanded', String(on));
        wakeSpring(this);
      },
      step(dt) {
        t.step(dt); count.step(dt);
        const all = itemEls.length;
        const out = Math.abs(count.to - count.x) < 1 ? count.to : Math.floor(count.x);
        itemEls.forEach((it, i) => {
          const vis = i >= all - out ? 1 : 0;
          it.w.to = vis; it.a.to = vis;
          it.w.step(dt); it.a.step(dt);
        });
      },
      rest() { return t.still() && count.still() && itemEls.every(it => it.w.still() && it.a.still()); },
      paint() {
        const q = clamp(t.x);
        const rgb = (a, b) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], q))).join(',')})`;
        plus.style.borderRadius = `${mix(16, 28, q)}px`;
        plus.style.background = rgb([214, 227, 248], [41, 92, 165]);
        plus.style.color = rgb([10, 47, 99], [255, 255, 255]);
        const [pIcon, xIcon] = plus.children;
        pIcon.style.opacity = q < 0.5 ? '1' : '0';
        xIcon.style.opacity = q < 0.5 ? '0' : '1';
        pIcon.style.scale = xIcon.style.scale = String(mix(1, 0.84, q));
        for (const { el, w, a } of itemEls) {
          el.style.setProperty('--w', String(Math.max(0, w.x)));
          el.style.opacity = String(clamp(a.x));
          el.firstElementChild.style.clipPath = `inset(0 0 0 ${100 * (1 - clamp(w.x))}% round 22px)`;
        }
      }
    };
    fabObj.paint();
    plus.onclick = () => fabObj.turn(!fabObj.open);
    wrap.addEventListener('click', e => {
      const btn = e.target.closest('[data-tx-fab]');
      if (!btn) return;
      fabObj.turn(false);
      dispatchExtra(btn.dataset.txFab);
    });
    document.addEventListener('pointerdown', e => {
      if (fabObj.open && !wrap.contains(e.target)) fabObj.turn(false);
    }, true);
  }

  /* ===== 10. iOS 26 Player Waves & Press Feedback (player (2).html) ===== */
  function enhanceMediaPlayer() {
    const pop = $('#mediaPlayerPopover');
    if (!pop) return;
    const head = pop.querySelector('.tp-name');
    if (head && !pop.querySelector('.tx-waves')) {
      const w = document.createElement('span');
      w.className = 'tx-waves';
      w.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
      head.appendChild(w);
      const bars = [...w.children];
      const animate = now => {
        const card = pop.querySelector('.teos-player');
        const playing = card && card.classList.contains('playing') && !pop.classList.contains('hidden');
        bars.forEach((b, i) => {
          const h = playing ? (4 + Math.abs(Math.sin(now / 190 + i * 1.15)) * 12) : 3;
          b.style.height = `${h.toFixed(1)}px`;
        });
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }
    pop.querySelectorAll('.tp-keys button').forEach(b => {
      b.addEventListener('pointerdown', () => b.classList.add('tx-down'));
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('tx-down')));
    });
    const timeWrap = pop.querySelector('.tp-time');
    if (timeWrap) {
      timeWrap.addEventListener('pointerdown', () => timeWrap.classList.add('tx-hold'));
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => timeWrap.addEventListener(ev, () => timeWrap.classList.remove('tx-hold')));
    }
  }

  function injectMenuWidgetButton() {
    const menu = $('#themeMenu');
    if (!menu || menu.classList.contains('hidden') || menu.querySelector('.tx-menu-extras-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tx-menu-extras-btn';
    btn.textContent = '✨ Виджеты и шторка';
    btn.onclick = () => {
      const backdrop = $('#menuBackdrop');
      if (backdrop) backdrop.click();
      setTimeout(openTxSheet, 50);
    };
    menu.appendChild(btn);
  }

  function injectLumoButtonInAccount() {
    const dlg = $('#accountDialog');
    if (!dlg || dlg.querySelector('#txOpenLumoBtn')) return;
    const head = dlg.querySelector('.dialoghead');
    if (!head) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'txOpenLumoBtn';
    btn.className = 'tx-menu-extras-btn';
    btn.style.marginBottom = '12px';
    btn.textContent = '✨ Войти в стиле Lumo (Apple / Google / OTP)';
    btn.onclick = () => {
      dlg.close();
      setTimeout(openTxLogin, 60);
    };
    head.after(btn);
  }

  function injectSettingsZoomSlider() {
    const sec = $('#settingsGeneral');
    if (!sec || sec.querySelector('#txSettingsZoomRow')) return;
    const row = document.createElement('div');
    row.id = 'txSettingsZoomRow';
    row.className = 'tx-zoom-row';
    row.innerHTML = '<span style="font-size:12.5px;font-weight:600;">Масштаб страницы</span><div id="txSetZoomHost" style="flex:1;display:flex;"></div><output id="txSetZoomOut">100%</output>';
    sec.appendChild(row);
    let lastSentSetZoom = 100;
    const slider = createSpringSlider(100, pct => {
      row.querySelector('#txSetZoomOut').textContent = `${pct}%`;
      const snapped = Math.round(pct / 10) * 10;
      if (snapped === lastSentSetZoom) return;
      lastSentSetZoom = snapped;
      window.lin?.command?.('zoom-reset');
      const steps = Math.round((snapped - 100) / 10);
      for (let i = 0; i < Math.abs(steps); i++) window.lin?.command?.(steps > 0 ? 'zoom-in' : 'zoom-out');
    });
    row.querySelector('#txSetZoomHost').appendChild(slider.el);
    enhancedSwitches.push(slider);
  }

  function dispatchExtra(name) {
    if (name === 'todo') openTxTodo();
    else if (name === 'time') openTxTime();
    else if (name === 'sheet') openTxSheet();
    else if (name === 'login') openTxLogin();
    else if (name === 'modal') openTxModal();
    else if (name === 'loader') openTxLoader();
    else if (name === 'say-yes') openTxSayYes();
  }

  document.addEventListener('DOMContentLoaded', () => {
    enhanceAllSwitches();
    buildStartFab();
    enhanceMediaPlayer();
    injectLumoButtonInAccount();
    injectSettingsZoomSlider();

    // Sync switch & slider theme style on theme/dark changes
    if (typeof MutationObserver === 'function') {
      new MutationObserver(() => {
        enhancedSwitches.forEach(s => s.syncTheme?.());
      }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });

      const menu = $('#themeMenu');
      if (menu) {
        new MutationObserver(() => {
          if (!menu.classList.contains('hidden')) injectMenuWidgetButton();
        }).observe(menu, { childList: true, attributes: true, attributeFilter: ['class'] });
      }
    }

    if (window.lin?.onState) {
      window.lin.onState(() => {
        setTimeout(() => enhancedSwitches.forEach(s => s.syncChecked?.()), 10);
      });
    }
    if (window.lin?.onEasterEgg) {
      window.lin.onEasterEgg(name => dispatchExtra(name));
    }
  });
})();

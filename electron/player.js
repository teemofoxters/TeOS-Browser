(() => {
  const EXPAND_THEMES = new Set(['material', 'blend', 'windows8-reborn', 'fluent']);
  const SQUARE_THEMES = new Set(['windows8', 'classic', 'serenity', 'macos9']);

  const songs = [];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  class Spring {
    constructor(v, k = 800, z = 0.6) {
      this.v = this.to = v;
      this.s = 0;
      this.k = k;
      this.c = 2 * z * Math.sqrt(k);
    }
    step(dt) {
      if (calm.matches) { this.v = this.to; this.s = 0; return; }
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        this.s += ((this.to - this.v) * this.k - this.s * this.c) * h;
        this.v += this.s * h;
      }
    }
  }

  function colour(img) {
    try {
      const n = 48, c = document.createElement('canvas');
      c.width = c.height = n;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, n, n);
      const d = x.getImageData(0, 0, n, n).data;
      const bin = Array.from({ length: 36 }, () => [0, 0, 0]);
      const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      for (let i = 0; i < d.length; i += 4) {
        const r = lin(d[i]), g = lin(d[i + 1]), b = lin(d[i + 2]);
        const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b);
        const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
        const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
        const A = 1.978 * l - 2.4286 * m + 0.4506 * s;
        const B = 0.0259 * l + 0.7828 * m - 0.8087 * s;
        const C = Math.hypot(A, B);
        if (C < 0.04) continue;
        const q = bin[Math.floor(((Math.atan2(B, A) * 18 / Math.PI) + 36) % 36)];
        q[0]++; q[1] += A / C; q[2] += B / C;
      }
      const sum = i => [-1, 0, 1].reduce((a, k) => a + bin[(i + k + 36) % 36][0], 0);
      let best = 0;
      for (let i = 1; i < 36; i++) if (sum(i) > sum(best)) best = i;
      const q = bin[best];
      if (!q[0]) return 'oklch(.6 .08 265)';
      const h = Math.atan2(q[2], q[1]) * 180 / Math.PI;
      return `oklch(.6 .13 ${((h + 360) % 360).toFixed(0)})`;
    } catch {
      return 'oklch(.6 .11 275)';
    }
  }

  function currentTheme() {
    return document.body.dataset.theme || 'blend';
  }
  function pTr(key) {
    const lang = document.documentElement.lang || 'ru';
    return window.TEOS_I18N ? window.TEOS_I18N.t(lang, key) : key;
  }

  function initPlayer() {
    const popover = document.getElementById('mediaPlayerPopover');
    const box = popover?.querySelector('.teos-player');
    if (!popover || !box) return;

    const coverEl = box.querySelector('.tp-cover');
    const titleEl = box.querySelector('.tp-title');
    const whoEl = box.querySelector('.tp-who');
    const timeWrap = box.querySelector('.tp-time');
    const wavePath = box.querySelector('.tp-wave');
    const restPath = box.querySelector('.tp-rest');
    const knobPath = box.querySelector('.tp-knob');
    const input = box.querySelector('.tp-range');
    const keysWrap = box.querySelector('.tp-keys');
    const keys = [...keysWrap.querySelectorAll('button')];
    const playL = box.querySelector('.tp-play .l');
    const playR = box.querySelector('.tp-play .r');
    const videoWrap = box.querySelector('.tp-video-wrap');
    const videoEl = box.querySelector('.tp-video');
    const fileBtn = box.querySelector('.tp-open-file');
    const fileInput = box.querySelector('.tp-file-input');
    const muteBtn = box.querySelector('.tp-mute');
    const closeBtn = box.querySelector('.tp-close');
    const toolbarBtn = document.getElementById('mediaPlayerButton');

    const GAP = 8;
    const push = keys.map(() => new Spring(0));
    const round = [new Spring(26), new Spring(26), new Spring(26)];
    const icon = new Spring(0, 800, 0.8);
    const wave = new Spring(0, 200, 0.8);
    const knob = new Spring(1);

    const mix = (a, b, t) => a + (b - a) * t;
    const BAR = [[[10, 7], [15, 7], [15, 39], [10, 39]], [[31, 7], [36, 7], [36, 39], [31, 39]]];
    const TRI = [[[12, 7], [25, 15], [25, 31], [12, 39]], [[25, 15], [38, 23], [38, 23], [25, 31]]];

    let sourceMode = 'idle'; // 'idle' | 'tab' | 'local'
    let tabMedia = null;
    let lastCoverUrl = '';
    let playing = false, down = -1, freeAt = 0;
    let phase = 0, at = 0, drag = false;
    let now = -1, localMedia = null, muted = false;

    function sizes(allowExpand) {
      const W = Math.max(200, keysWrap.clientWidth - GAP * 2);
      const side = Math.min(80, W * 0.25);
      const base = [W - side * 2, side, side];
      const w = [...base];
      if (allowExpand) {
        push.forEach((p, i) => {
          const more = base[i] * 0.15 * p.v;
          const near = [i - 1, i + 1].filter(j => keys[j]);
          w[i] += more;
          near.forEach(j => { w[j] -= more / near.length; });
        });
      }
      return w;
    }

    function drawIcon(t) {
      [playL, playR].forEach((el, k) => {
        if (!el) return;
        el.setAttribute('d', 'M' + TRI[k].map((p, i) => p.map((v, j) => mix(v, BAR[k][i][j], t).toFixed(2)).join(' ')).join('L') + 'Z');
      });
    }

    function drawWave() {
      const W = Math.max(120, timeWrap.clientWidth);
      const H = 22, L = 32, A = 3 * wave.v;
      const clamped = Math.max(0, Math.min(1, at));
      const x = 2 + (W - 4) * clamped;
      const end = x - 8;
      let d = '';
      if (end > 2) {
        const y = v => H + A * Math.min(1, (end - v) / 12, (v + 6) / 12) * Math.sin((v - phase) / L * Math.PI * 2);
        d = `M2 ${y(2).toFixed(2)}`;
        for (let v = 4; v < end; v += 2) d += `L${v} ${y(v).toFixed(2)}`;
        d += `L${end.toFixed(1)} ${H}`;
      }
      wavePath.setAttribute('d', d);
      restPath.setAttribute('d', x + 8 < W - 2 ? `M${(x + 8).toFixed(1)} ${H}H${W - 2}` : '');
      const k = 8 * knob.v;
      knobPath.setAttribute('d', `M${x.toFixed(1)} ${(H - k).toFixed(1)}V${(H + k).toFixed(1)}`);
    }

    async function setCover(url) {
      if (url === lastCoverUrl) return;
      lastCoverUrl = url || '';
      if (!url) {
        coverEl.innerHTML = '';
        box.style.setProperty('--seed', 'oklch(.6 .11 275)');
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.alt = '';
      img.src = url;
      await img.decode().catch(() => {});
      if (url !== lastCoverUrl) return;
      box.style.setProperty('--seed', colour(img));
      const old = [...coverEl.children];
      coverEl.append(img);
      if (old.length) {
        img.classList.add('out');
        img.offsetWidth;
        img.classList.remove('out');
        setTimeout(() => old.forEach(o => o.remove()), 480);
      }
    }

    function setIdleUi() {
      sourceMode = 'idle';
      playing = false;
      at = 0;
      titleEl.textContent = pTr('playerNothingPlaying');
      whoEl.textContent = pTr('playerIdleHint');
      setCover('');
      videoWrap.hidden = true;
      box.classList.remove('has-video');
      muteBtn.textContent = '🔊';
      toolbarBtn?.classList.remove('playing-media');
    }

    function stopLocalMedia() {
      if (localMedia) {
        localMedia.pause();
        if (localMedia === videoEl) {
          videoEl.removeAttribute('src');
          videoEl.load();
        }
        localMedia = null;
      }
      videoWrap.hidden = true;
      box.classList.remove('has-video');
    }

    function loadLocal(i, autoPlay = true) {
      if (!songs.length) { setIdleUi(); return; }
      now = (i + songs.length) % songs.length;
      const s = songs[now];
      stopLocalMedia();
      sourceMode = 'local';
      at = 0;
      titleEl.textContent = s.name;
      whoEl.textContent = s.who;
      setCover('');

      if (s.kind === 'video') {
        videoWrap.hidden = false;
        box.classList.add('has-video');
        videoEl.src = s.url;
        videoEl.muted = muted;
        localMedia = videoEl;
        videoEl.onended = () => loadLocal(now + 1, true);
      } else {
        const aud = new Audio(s.url);
        aud.muted = muted;
        aud.onended = () => loadLocal(now + 1, true);
        localMedia = aud;
      }

      playing = autoPlay;
      if (autoPlay) localMedia.play().catch(() => {});
      keys[0].setAttribute('aria-label', playing ? 'Пауза' : 'Играть');
      toolbarBtn?.classList.toggle('playing-media', playing);
    }

    async function pollTabMedia() {
      if (!window.lin?.getTabMedia) return;
      try {
        const info = await window.lin.getTabMedia();
        if (sourceMode === 'local' && playing) {
          toolbarBtn?.classList.add('playing-media');
          return;
        }
        if (info && info.active) {
          if (sourceMode === 'local' && !playing && info.playing) stopLocalMedia();
          if (sourceMode !== 'local' || info.playing) {
            sourceMode = 'tab';
            tabMedia = info;
            titleEl.textContent = info.title || info.tabTitle || pTr('playerTabMedia');
            whoEl.textContent = info.artist || (info.isVideo ? pTr('playerTabVideo') : pTr('playerTabAudio'));
            playing = !!info.playing;
            muted = !!info.muted;
            muteBtn.textContent = muted ? '🔇' : '🔊';
            if (!drag && info.duration > 0) at = Math.min(1, info.currentTime / info.duration);
            else if (!drag && !info.duration) at = playing ? 0.5 : 0;
            setCover(info.cover || '');
            keys[0].setAttribute('aria-label', playing ? 'Пауза' : 'Играть');
            toolbarBtn?.classList.toggle('playing-media', playing);
          }
        } else if (sourceMode === 'tab') {
          tabMedia = null;
          if (songs.length) loadLocal(now >= 0 ? now : 0, false);
          else setIdleUi();
        } else if (sourceMode === 'idle') {
          toolbarBtn?.classList.remove('playing-media');
        }
      } catch {}
    }

    function addLocalFiles(fileList) {
      const files = [...(fileList || [])].filter(f => /^(audio|video)\//i.test(f.type) || /\.(mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|mkv)$/i.test(f.name));
      if (!files.length) return;
      let firstIdx = -1;
      for (const file of files) {
        const url = URL.createObjectURL(file);
        const isVideo = /^video\//i.test(file.type) || /\.(mp4|webm|mov|mkv)$/i.test(file.name);
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        const idx = songs.push({
          name: cleanName,
          who: isVideo ? pTr('playerLocalVideo') : pTr('playerLocalAudio'),
          url,
          kind: isVideo ? 'video' : 'audio'
        }) - 1;
        if (firstIdx < 0) firstIdx = idx;
      }
      if (firstIdx >= 0) loadLocal(firstIdx, true);
    }

    keys.forEach((b, i) => {
      b.onpointerdown = e => {
        b.setPointerCapture(e.pointerId);
        down = i;
        freeAt = performance.now() + 110;
      };
      b.onpointerup = b.onpointercancel = () => {
        const f = i;
        setTimeout(() => { if (down === f) down = -1; }, Math.max(0, freeAt - performance.now()));
      };
      b.onclick = async () => {
        if (sourceMode === 'tab' && tabMedia) {
          const act = i === 0 ? 'toggle' : Number(b.dataset.go) < 0 ? 'prev' : 'next';
          await window.lin?.controlTabMedia?.({ tabId: tabMedia.tabId, action: act });
          setTimeout(pollTabMedia, 140);
          return;
        }
        if (sourceMode === 'local' && localMedia) {
          if (i === 0) {
            playing = !playing;
            if (playing) localMedia.play().catch(() => {});
            else localMedia.pause();
            toolbarBtn?.classList.toggle('playing-media', playing);
          } else {
            loadLocal(now + Number(b.dataset.go || 1), playing);
          }
          return;
        }
        // Idle: try detecting tab media immediately, otherwise open file picker on Play
        await pollTabMedia();
        if (sourceMode === 'tab' && tabMedia && i === 0) {
          await window.lin?.controlTabMedia?.({ tabId: tabMedia.tabId, action: 'toggle' });
          setTimeout(pollTabMedia, 140);
        } else if (i === 0) {
          fileInput.click();
        }
      };
    });

    input.onpointerdown = () => { drag = true; };
    input.onpointerup = input.onpointercancel = () => { drag = false; };
    input.oninput = () => {
      at = input.value / 1000;
      if (sourceMode === 'local' && localMedia && Number.isFinite(localMedia.duration) && localMedia.duration > 0) {
        localMedia.currentTime = at * localMedia.duration;
      } else if (sourceMode === 'tab' && tabMedia) {
        window.lin?.controlTabMedia?.({ tabId: tabMedia.tabId, action: 'seek', value: at });
      }
    };

    videoEl.onclick = () => keys[0].click();
    fileBtn.onclick = () => fileInput.click();
    fileInput.onchange = e => { addLocalFiles(e.target.files); e.target.value = ''; };
    muteBtn.onclick = async () => {
      if (sourceMode === 'tab' && tabMedia) {
        await window.lin?.controlTabMedia?.({ tabId: tabMedia.tabId, action: 'mute' });
        setTimeout(pollTabMedia, 120);
        return;
      }
      muted = !muted;
      if (localMedia) localMedia.muted = muted;
      muteBtn.textContent = muted ? '🔇' : '🔊';
    };
    closeBtn.onclick = () => window.TeosMediaPlayer?.close();

    box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('drag-over'); });
    box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
    box.addEventListener('drop', e => {
      e.preventDefault();
      box.classList.remove('drag-over');
      addLocalFiles(e.dataTransfer?.files);
    });

    let last = 0;
    function frame(t) {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      if (playing && !drag) {
        if (sourceMode === 'local' && localMedia && Number.isFinite(localMedia.duration) && localMedia.duration > 0) {
          at = Math.min(1, localMedia.currentTime / localMedia.duration);
        } else if (sourceMode === 'tab' && tabMedia && tabMedia.duration > 0) {
          at = Math.min(1, at + dt / tabMedia.duration);
        }
      }
      if (playing) phase += dt * 32;

      const theme = currentTheme();
      const allowExpand = EXPAND_THEMES.has(theme);
      const isSquare = SQUARE_THEMES.has(theme);

      push.forEach((p, i) => { p.to = allowExpand && down === i ? 1 : 0; p.step(dt); });
      round.forEach((r, i) => {
        if (isSquare) r.to = 0;
        else if (allowExpand) r.to = down === i ? 10 : (i === 0 && playing ? 16 : 26);
        else r.to = theme === 'ios26' || theme === 'ios7' ? 22 : theme === 'mavericks' || theme === 'yosemite' || theme === 'aero' ? 8 : 12;
        r.step(dt);
      });
      icon.to = playing ? 1 : 0; icon.step(dt);
      wave.to = playing && !drag ? 1 : 0; wave.step(dt);
      knob.to = drag ? 1.35 : 1; knob.step(dt);

      if (!popover.classList.contains('hidden')) {
        const w = sizes(allowExpand);
        keys.forEach((b, i) => {
          b.style.width = w[i].toFixed(2) + 'px';
          b.style.marginLeft = i ? GAP + 'px' : '0';
          b.style.borderRadius = isSquare ? '0px' : Math.max(0, round[i].v).toFixed(1) + 'px';
        });
        drawIcon(icon.v);
        drawWave();
        if (!drag) input.value = Math.round(at * 1000);
      }
      requestAnimationFrame(frame);
    }

    setIdleUi();
    pollTabMedia();
    setInterval(pollTabMedia, 800);
    requestAnimationFrame(frame);
  }

  window.TeosMediaPlayer = {
    init: initPlayer,
    close() {
      const pop = document.getElementById('mediaPlayerPopover');
      if (pop && !pop.classList.contains('hidden')) {
        pop.classList.add('hidden');
        document.getElementById('mediaPlayerButton')?.classList.remove('active');
        window.dispatchEvent(new CustomEvent('teos-overlay-changed'));
      }
    },
    toggle() {
      const pop = document.getElementById('mediaPlayerPopover');
      if (!pop) return;
      const willOpen = pop.classList.contains('hidden');
      pop.classList.toggle('hidden', !willOpen);
      document.getElementById('mediaPlayerButton')?.classList.toggle('active', willOpen);
      window.dispatchEvent(new CustomEvent('teos-overlay-changed'));
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayer);
  } else {
    initPlayer();
  }
})();

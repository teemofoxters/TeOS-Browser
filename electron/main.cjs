const { app, BrowserWindow, WebContentsView, ipcMain, session, shell, Menu, clipboard, safeStorage, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const packageInfo = require('../package.json');

const PRODUCT_NAME = process.platform === 'linux' ? 'TeOS Browser Beta' : 'TeOS Browser';
const DISPLAY_VERSION = packageInfo.displayVersion || '1.0 X Remake';
app.setName(PRODUCT_NAME);
if (process.platform === 'win32') app.setAppUserModelId('com.teos.browser');
app.userAgentFallback = `${app.userAgentFallback} TeOSBrowser/${packageInfo.version}`;

const scryptAsync = promisify(scrypt);
const RELEASE_LABEL = `TeOS Browser ${DISPLAY_VERSION}`;
const BUILD_CODENAME = 'TeOS_X_1.0';
const MATERIAL_PASSWORD_SALT = Buffer.from('12801a8988fca318c7dea57856fcdc5e', 'hex');
const MATERIAL_PASSWORD_HASH = Buffer.from('ccab70e11dd15150458349ca2f6edf7fe18a41bffa01716118a5058e78de6ba7', 'hex');
const PASSWORD_SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const CHROME_HEIGHT = 112;
let win;
let tabs = [];
let closedTabs = [];
let selectedId;
let history = [];
let downloads = [];
let overlayActive = false;
let overlaySeq = 0;
let topInset = 0;
let isHtmlFullscreen = false;
const defaultPrefs = () => ({ lang: 'ru', engine: 'DuckDuckGo', theme: 'blend', dark: false, legacyMode: false, seenWhatsNewX: false, classicBanner: 'Windows 2000 Pro', md3Palette: 'violet', ios26IconMode: 'default', ios26IconTint: '#38bdf8', home: 'teos://home', restore: true, accountServer: '', spoofPlatform: '', spoofVersion: '', tileTargets: {}, tileAppearance: {}, themeBackgrounds: {}, tileOrder: {}, tileSizes: {}, folders: {}, hiddenTiles: {}, customTiles: [], blockAds: true });
const SPOOF_VERSIONS = {
  '0.9': { semver: '0.9.0', display: '0.9 Release' },
  '1.0(X)': { semver: '1.0.0', display: '1.0 (X)' },
  'X SP1': { semver: '1.1.0', display: 'X SP1' }
};
function effectiveVersionInfo() {
  const sp = SPOOF_VERSIONS[prefs.spoofVersion || ''];
  if (sp) return { semver: sp.semver, display: sp.display, spoofed: prefs.spoofVersion };
  return { semver: packageInfo.version || '1.0.1', display: DISPLAY_VERSION, spoofed: '' };
}
function compareSemver(a, b) {
  const pa = String(a || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const da = pa[i] || 0, db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}
const MAIN_I18N = {
  ru: { newTab: 'Новая вкладка', privateTab: 'Приватная вкладка', pin: 'Закрепить вкладку', unpin: 'Открепить вкладку', group: 'Назначить группу…', duplicate: 'Дублировать вкладку', reloadTab: 'Обновить вкладку', mute: 'Выключить звук', unmute: 'Включить звук', closeOthers: 'Закрыть другие вкладки', closeTab: 'Закрыть вкладку', openLink: 'Открыть ссылку в новой вкладке', copyLink: 'Скопировать адрес ссылки', pip: 'Картинка в картинке', copy: 'Копировать', cut: 'Вырезать', paste: 'Вставить', searchIn: 'Найти «{q}» в {e}', back: 'Назад', forward: 'Вперёд', reload: 'Обновить', inspect: 'Просмотреть код элемента', adminTitle: 'Админ панель TeOS', adminMsg: 'Упс, вы не админ', adminDetail: 'Доступ к секретной панели администратора TeOS запрещён. (Даже если вы правда админ 😉)' },
  en: { newTab: 'New Tab', privateTab: 'Private Tab', pin: 'Pin tab', unpin: 'Unpin tab', group: 'Set group…', duplicate: 'Duplicate tab', reloadTab: 'Reload tab', mute: 'Mute tab', unmute: 'Unmute tab', closeOthers: 'Close other tabs', closeTab: 'Close tab', openLink: 'Open link in new tab', copyLink: 'Copy link address', pip: 'Picture-in-Picture', copy: 'Copy', cut: 'Cut', paste: 'Paste', searchIn: 'Search "{q}" with {e}', back: 'Back', forward: 'Forward', reload: 'Reload', inspect: 'Inspect Element', adminTitle: 'TeOS Admin Panel', adminMsg: 'Oops, you are not an admin', adminDetail: 'Access to the secret TeOS Admin Panel is denied. (Even if you really are an admin 😉)' },
  uk: { newTab: 'Нова вкладка', privateTab: 'Приватна вкладка', pin: 'Закріпити вкладку', unpin: 'Відкріпити вкладку', group: 'Призначити групу…', duplicate: 'Дублювати вкладку', reloadTab: 'Оновити вкладку', mute: 'Вимкнути звук', unmute: 'Увімкнути звук', closeOthers: 'Закрити інші вкладки', closeTab: 'Закрити вкладку', openLink: 'Відкрити посилання в новій вкладці', copyLink: 'Скопіювати адресу посилання', pip: 'Картинка в картинці', copy: 'Копіювати', cut: 'Вирізати', paste: 'Вставити', searchIn: 'Знайти «{q}» у {e}', back: 'Назад', forward: 'Вперед', reload: 'Оновити', inspect: 'Переглянути код елемента', adminTitle: 'Адмін панель TeOS', adminMsg: 'Упс, ви не адмін', adminDetail: 'Доступ до секретної панелі адміністратора TeOS заборонено. (Навіть якщо ви справді адмін 😉)' },
  zh: { newTab: '新标签页', privateTab: '隐私标签页', pin: '固定标签页', unpin: '取消固定标签页', group: '设置分组…', duplicate: '复制标签页', reloadTab: '刷新标签页', mute: '静音标签页', unmute: '取消静音', closeOthers: '关闭其他标签页', closeTab: '关闭标签页', openLink: '在新标签页中打开链接', copyLink: '复制链接地址', pip: '画中画', copy: '复制', cut: '剪切', paste: '粘贴', searchIn: '使用 {e} 搜索“{q}”', back: '后退', forward: '前进', reload: '刷新', inspect: '检查元素', adminTitle: 'TeOS 管理员面板', adminMsg: '哎呀，您不是管理员', adminDetail: '无权访问 TeOS 秘密管理员面板。（就算您真的是管理员也不行 😉）' },
  ja: { newTab: '新しいタブ', privateTab: 'プライベートタブ', pin: 'タブを固定', unpin: 'タブの固定を解除', group: 'グループを設定…', duplicate: 'タブを複製', reloadTab: 'タブを再読み込み', mute: 'タブをミュート', unmute: 'ミュート解除', closeOthers: '他のタブを閉じる', closeTab: 'タブを閉じる', openLink: '新しいタブでリンクを開く', copyLink: 'リンクアドレスをコピー', pip: 'ピクチャ・イン・ピクチャ', copy: 'コピー', cut: '切り取り', paste: '貼り付け', searchIn: '{e} で「{q}」を検索', back: '戻る', forward: '進む', reload: '再読み込み', inspect: '要素を検証', adminTitle: 'TeOS 管理者パネル', adminMsg: 'おっと、管理者ではありません', adminDetail: '秘密の TeOS 管理者パネルへのアクセスは拒否されました。（本当に管理者でもダメです 😉）' }
};
const mt = key => (MAIN_I18N[prefs.lang] || MAIN_I18N.ru)[key] || MAIN_I18N.ru[key] || key;
let prefs = defaultPrefs();
let profiles = [{ id: 'default', name: 'Мой профиль' }];
let profile = profiles[0];
let profileDir = '';
let profileDb = '';
let legacyDb = '';
let accountSession = null;
let accountFile = '';
let localAccountsFile = '';
let materialUnlockFailures = 0;
let materialUnlockUntil = 0;
const adHosts = ['doubleclick.net','googlesyndication.com','googleadservices.com','adservice.google.com','adnxs.com','adsrvr.org','criteo.com','taboola.com','outbrain.com','scorecardresearch.com','amazon-adsystem.com','rubiconproject.com','pubmatic.com','openx.net','casalemedia.com','quantserve.com','hotjar.com','segment.io','mixpanel.com','analytics.tiktok.com'];
const engines = {
  DuckDuckGo: q => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  Google: q => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  Bing: q => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  Yahoo: q => `https://search.yahoo.com/search?p=${encodeURIComponent(q)}`
};
const id = () => Math.random().toString(36).slice(2, 11);
const selected = () => tabs.find(t => t.id === selectedId);

function state() {
  const current = selected();
  const verInfo = effectiveVersionInfo();
  return {
    productName: PRODUCT_NAME,
    version: verInfo.display,
    semver: verInfo.semver,
    spoofVersion: verInfo.spoofed,
    releaseLabel: `${PRODUCT_NAME} ${verInfo.display}`,
    buildCodename: BUILD_CODENAME,
    platform: prefs.spoofPlatform || process.platform,
    realPlatform: process.platform,
    spoofPlatform: prefs.spoofPlatform || '',
    tabs: tabs.map(({ id, title, url, favicon, pinned, group, isPrivate, loading, muted }) => ({ id, title, url, favicon, pinned, group, isPrivate, loading, muted })),
    selectedId,
    address: current?.url || '',
    canGoBack: !!current?.view.webContents.navigationHistory?.canGoBack(),
    canGoForward: !!current?.view.webContents.navigationHistory?.canGoForward(),
    canReopen: closedTabs.length > 0,
    zoom: current?.zoom || 100,
    title: current?.title || '',
    history: history.slice(0, 40),
    downloads: downloads.slice(0, 25),
    prefs,
    account: accountSession ? { authenticated: true, nickname: accountSession.user.nickname, email: accountSession.user.email, email2fa: accountSession.user.email2fa, local: !!accountSession.user.local } : { authenticated: false, local: false },
    profile: { id: profile.id, name: profile.name, guest: !!profile.guest },
    profiles: profiles.map(({ id, name }) => ({ id, name }))
  };
}
function sendState() { if (win && !win.isDestroyed()) win.webContents.send('browser:state', state()); }

async function loadAccountSession() {
  try { if (accountFile && fs.existsSync(accountFile) && await safeStorage.isAsyncEncryptionAvailable()) accountSession = JSON.parse(await safeStorage.decryptStringAsync(fs.readFileSync(accountFile))); } catch { accountSession = null; }
}
async function storeAccountSession(next) {
  accountSession = next;
  try {
    if (!accountFile) return false;
    if (!next) { if (fs.existsSync(accountFile)) fs.unlinkSync(accountFile); return true; }
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return false;
    const encrypted = await safeStorage.encryptStringAsync(JSON.stringify(next));
    fs.mkdirSync(path.dirname(accountFile), { recursive: true });
    const temp = `${accountFile}.tmp`;
    fs.writeFileSync(temp, encrypted, { mode: 0o600 });
    fs.renameSync(temp, accountFile);
    return true;
  } catch { return false; }
}
function validateAccountPassword(password) {
  const length = [...password].length;
  if (length < 12 || length > 128) throw new Error('Пароль должен содержать от 12 до 128 символов.');
  const normalized = password.normalize('NFKC').toLowerCase();
  if (/^(.)\1{11,}$/u.test(normalized) || ['password123456','qwerty123456','123456789012','iloveyou1234','admin1234567'].includes(normalized)) {
    throw new Error('Этот пароль слишком легко угадать. Придумайте длинную уникальную фразу.');
  }
}
function readLocalAccounts() {
  if (!localAccountsFile || !fs.existsSync(localAccountsFile)) return { version: 1, accounts: [] };
  const data = JSON.parse(fs.readFileSync(localAccountsFile, 'utf8'));
  if (data?.version !== 1 || !Array.isArray(data.accounts)) throw new Error('Файл локальных аккаунтов повреждён и не был изменён.');
  return data;
}
function writeLocalAccounts(data) {
  fs.mkdirSync(path.dirname(localAccountsFile), { recursive: true });
  const temp = `${localAccountsFile}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(temp, localAccountsFile);
    if (process.platform !== 'win32') fs.chmodSync(localAccountsFile, 0o600);
  } catch (error) {
    try { fs.unlinkSync(temp); } catch {}
    throw error;
  }
}
async function hashAccountPassword(password, salt = randomBytes(16)) {
  const hash = await scryptAsync(password, salt, 64, PASSWORD_SCRYPT);
  return { scheme: 'scrypt', N: PASSWORD_SCRYPT.N, r: PASSWORD_SCRYPT.r, p: PASSWORD_SCRYPT.p, salt: salt.toString('hex'), hash: hash.toString('hex') };
}
async function handleLocalAccountAction(action, payload, sender) {
  try {
    const nickname = String(payload.nickname || '').trim().normalize('NFKC');
    const nicknameKey = nickname.toLocaleLowerCase();
    const password = String(payload.password || '');
    if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(nickname)) throw new Error('Ник: от 3 до 24 букв, цифр, точек, тире или подчёркиваний.');
    const store = readLocalAccounts();
    if (action === 'register') {
      validateAccountPassword(password);
      if (payload.email2fa) throw new Error('Код по email заработает после подключения сервера. Для локального аккаунта отключите эту настройку.');
      const email = String(payload.email || '').trim().toLowerCase() || null;
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Укажите корректный email.');
      if (store.accounts.some(account => String(account.nicknameKey || account.nickname).toLocaleLowerCase() === nicknameKey)) throw new Error('Такой ник уже занят на этом устройстве.');
      const passwordRecord = await hashAccountPassword(password);
      store.accounts.push({ nickname, nicknameKey, email, password: passwordRecord, createdAt: new Date().toISOString() });
      writeLocalAccounts(store);
    } else if (action === 'login') {
      const account = store.accounts.find(item => String(item.nicknameKey || item.nickname).toLocaleLowerCase() === nicknameKey);
      const salt = account?.password?.salt ? Buffer.from(account.password.salt, 'hex') : Buffer.alloc(16, 0x5a);
      const expected = account?.password?.hash ? Buffer.from(account.password.hash, 'hex') : Buffer.alloc(64, 0x5a);
      const cost = account?.password?.N === 32768 ? account.password.N : 16384;
      const derived = await scryptAsync(password, salt, expected.length, { N: cost, r: account?.password?.r || 8, p: account?.password?.p || 1, maxmem: 64 * 1024 * 1024 });
      if (!account || derived.length !== expected.length || !timingSafeEqual(derived, expected)) throw new Error('Неверный ник или пароль.');
    }
    const user = action === 'register' ? store.accounts.at(-1) : store.accounts.find(item => String(item.nicknameKey || item.nickname).toLocaleLowerCase() === nicknameKey);
    const sessionStored = await storeAccountSession({ server: 'local', token: randomBytes(32).toString('base64url'), user: { nickname: user.nickname, email: user.email, email2fa: false, local: true } });
    sendState();
    sender.send('browser:account-result', { action: `local-${action}`, ok: true, data: { user: { nickname: user.nickname, email: user.email, email2fa: false, local: true }, sessionStored } });
  } catch (error) {
    if (!sender.isDestroyed()) sender.send('browser:account-result', { action: `local-${action}`, ok: false, error: error.message || 'Не удалось сохранить локальный аккаунт.' });
  }
}
async function verifyMaterialPassword(password, sender) {
  if (Date.now() < materialUnlockUntil) {
    sender.send('browser:material-unlock-result', { ok: false, error: 'Слишком много попыток. Подождите 30 секунд.' });
    return;
  }
  let ok = false;
  try {
    const value = String(password || '');
    if (Buffer.byteLength(value, 'utf8') <= 128) {
      const actual = await scryptAsync(value, MATERIAL_PASSWORD_SALT, MATERIAL_PASSWORD_HASH.length, PASSWORD_SCRYPT);
      ok = timingSafeEqual(actual, MATERIAL_PASSWORD_HASH);
    }
  } catch {}
  if (ok) materialUnlockFailures = 0;
  else if (++materialUnlockFailures >= 5) { materialUnlockFailures = 0; materialUnlockUntil = Date.now() + 30_000; }
  if (!sender.isDestroyed()) sender.send('browser:material-unlock-result', { ok, error: ok ? '' : 'Пароль не подошёл.' });
}
function normalizeAccountServer(value) {
  let url; try { url = new URL(String(value || '').trim()); } catch { throw new Error('Введите адрес сервера аккаунтов.'); }
  const local = ['localhost','127.0.0.1','::1'].includes(url.hostname);
  if (!['https:','http:'].includes(url.protocol) || (url.protocol !== 'https:' && !local) || url.username || url.password || url.search || url.hash) throw new Error('Для сервера нужен HTTPS-адрес (HTTP разрешён только для localhost).');
  return url.href.replace(/\/$/, '');
}
async function accountApi(serverUrl, endpoint, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${serverUrl}${endpoint}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
  let result = {}; try { result = await response.json(); } catch {}
  if (!response.ok) throw new Error(result.error || `Сервер ответил с ошибкой (${response.status}).`);
  return result;
}
async function handleAccountAction(action, payload, sender) {
  try {
    if (action === 'logout' && accountSession?.user.local) {
      await storeAccountSession(null); sendState(); sender.send('browser:account-result', { action, ok: true, data: {} }); return;
    }
    const serverUrl = normalizeAccountServer(payload.server || accountSession?.server || prefs.accountServer);
    if (action === 'register') {
      const data = await accountApi(serverUrl, '/v1/auth/register', { method: 'POST', body: { nickname: payload.nickname, password: payload.password, email: payload.email, email2fa: !!payload.email2fa } });
      if (data.token) { const stored = await storeAccountSession({ server: serverUrl, token: data.token, user: data.user }); sendState(); sender.send('browser:account-result', { action, ok: true, data: { user: data.user, sessionStored: stored } }); }
      else sender.send('browser:account-result', { action, ok: true, data });
    } else if (action === 'login') {
      const data = await accountApi(serverUrl, '/v1/auth/login', { method: 'POST', body: { nickname: payload.nickname, password: payload.password } });
      if (data.token) { const stored = await storeAccountSession({ server: serverUrl, token: data.token, user: data.user }); sendState(); sender.send('browser:account-result', { action, ok: true, data: { user: data.user, sessionStored: stored } }); }
      else sender.send('browser:account-result', { action, ok: true, data });
    } else if (action === 'verify') {
      const data = await accountApi(serverUrl, '/v1/auth/verify-email', { method: 'POST', body: { challengeId: payload.challengeId, code: payload.code } });
      const stored = await storeAccountSession({ server: serverUrl, token: data.token, user: data.user }); sendState(); sender.send('browser:account-result', { action, ok: true, data: { user: data.user, sessionStored: stored } });
    } else if (action === 'sync-get') {
      if (!accountSession) throw new Error('Сначала войдите в аккаунт.');
      if (accountSession.user.local) throw new Error('Синхронизация появится после подключения сервера.');
      const data = await accountApi(accountSession.server, '/v1/sync', { token: accountSession.token });
      sender.send('browser:account-sync-data', data.data || { preferences: {}, bookmarks: [] });
      sender.send('browser:account-result', { action, ok: true, data: { updatedAt: data.updatedAt } });
    } else if (action === 'sync-put') {
      if (!accountSession) throw new Error('Сначала войдите в аккаунт.');
      if (accountSession.user.local) throw new Error('Синхронизация появится после подключения сервера.');
      const data = await accountApi(accountSession.server, '/v1/sync', { method: 'PUT', token: accountSession.token, body: payload.data });
      sender.send('browser:account-result', { action, ok: true, data });
    } else if (action === 'logout') {
      await storeAccountSession(null); sendState(); sender.send('browser:account-result', { action, ok: true, data: {} });
    }
  } catch (error) { if (!sender.isDestroyed()) sender.send('browser:account-result', { action, ok: false, error: error.message || 'Не удалось связаться с сервером.' }); }
}

function updateBounds() {
  if (!win || win.isDestroyed()) return;
  const { width, height } = win.getContentBounds();
  const y = isHtmlFullscreen ? 0 : (CHROME_HEIGHT + topInset);
  const viewHeight = Math.max(0, height - y);
  for (const tab of tabs) {
    const isPageVisible = !overlayActive && tab.id === selectedId && !!tab.url && tab.url !== 'about:blank';
    tab.view.setVisible(isPageVisible);
    tab.view.setBounds({ x: 0, y, width, height: viewHeight });
  }
}

async function handleOverlayState(payload) {
  const nextActive = !!payload.active;
  const nextInset = Math.max(0, Math.min(120, Number(payload.topInset) || 0));
  const wasActive = overlayActive;
  topInset = nextInset;
  const seq = ++overlaySeq;

  if (nextActive && !wasActive) {
    const current = selected();
    const hasWebPage = current && !!current.url && current.url !== 'about:blank';
    if (hasWebPage) {
      let snapshot = '';
      try {
        const image = await Promise.race([
          current.view.webContents.capturePage(),
          new Promise(resolve => setTimeout(() => resolve(null), 90))
        ]);
        if (image && !image.isEmpty()) snapshot = image.toDataURL();
      } catch {}
      if (seq !== overlaySeq) return;
      if (win && !win.isDestroyed()) win.webContents.send('browser:page-snapshot', snapshot);
    } else if (win && !win.isDestroyed()) {
      win.webContents.send('browser:page-snapshot', '');
    }
    overlayActive = true;
    updateBounds();
    return;
  }

  overlayActive = nextActive;
  if (!nextActive && win && !win.isDestroyed()) {
    win.webContents.send('browser:page-snapshot', '');
  }
  updateBounds();
}

function showTabContextMenu(tabId) {
  const target = tabs.find(t => t.id === tabId);
  if (!target || !win) return;
  const template = [
    { label: target.pinned ? mt('unpin') : mt('pin'), click: () => { target.pinned = !target.pinned; sendState(); } },
    { label: mt('group'), click: () => { if (win && !win.isDestroyed()) win.webContents.send('browser:prompt-group', { id: target.id, group: target.group || '' }); } },
    { type: 'separator' },
    { label: mt('duplicate'), click: () => { createTab(target.url || '', target.isPrivate); } },
    { label: mt('reloadTab'), enabled: !!target.url, click: () => { target.view.webContents.reload(); } },
    { label: target.muted ? mt('unmute') : mt('mute'), click: () => { target.muted = !target.muted; target.view.webContents.setAudioMuted(target.muted); sendState(); } },
    { type: 'separator' },
    { label: mt('closeOthers'), enabled: tabs.length > 1, click: () => { closeOtherTabs(target.id); } },
    { label: mt('closeTab'), click: () => { closeTab(target.id); } }
  ];
  Menu.buildFromTemplate(template).popup({ window: win });
}

function attachEvents(tab) {
  const wc = tab.view.webContents;
  if (!wc.getUserAgent().includes('TeOSBrowser/')) wc.setUserAgent(`${wc.getUserAgent()} TeOSBrowser/${packageInfo.version}`);
  wc.on('page-title-updated', (_e, title) => { tab.title = title || 'Новая вкладка'; sendState(); });
  wc.on('page-favicon-updated', (_e, favicons) => { tab.favicon = Array.isArray(favicons) && favicons[0] ? favicons[0] : ''; sendState(); });
  wc.on('did-start-loading', () => { tab.loading = true; sendState(); });
  wc.on('did-stop-loading', () => { tab.loading = false; sendState(); });
  wc.on('did-navigate', (_e, url) => {
    tab.url = url === 'about:blank' ? '' : url;
    tab.title = url === 'about:blank' ? mt('newTab') : wc.getTitle() || (() => { try { return new URL(url).hostname; } catch { return url; } })();
    if (url === 'about:blank') tab.favicon = '';
    updateBounds();
    if (!tab.isPrivate && /^https?:/.test(url)) { history.unshift({ title: tab.title, url, date: Date.now() }); history = history.slice(0, 1000); }
    sendState();
  });
  wc.on('did-navigate-in-page', (_e, url, isMainFrame) => {
    if (!isMainFrame) return;
    tab.url = url === 'about:blank' ? '' : url;
    updateBounds();
    sendState();
  });
  const injectMediaHook = frame => {
    try {
      if (frame && !frame.isDestroyed?.() && /^https?:\/\//i.test(frame.url || '')) {
        frame.executeJavaScript(MEDIA_HOOK_SCRIPT).catch(() => {});
      }
    } catch {}
  };
  wc.on('dom-ready', () => {
    try { wc.mainFrame?.framesInSubtree?.forEach(injectMediaHook); } catch {}
  });
  wc.on('did-frame-finish-load', (_e, _isMain, _fId, _fName) => {
    try { wc.mainFrame?.framesInSubtree?.forEach(injectMediaHook); } catch {}
  });
  wc.on('did-finish-load', () => {
    try { wc.mainFrame?.framesInSubtree?.forEach(injectMediaHook); } catch {}
    sendState();
  });
  wc.on('found-in-page', (_e, result) => {
    if (tab.id === selectedId && win && !win.isDestroyed()) {
      win.webContents.send('browser:find-result', { activeMatchOrdinal: result.activeMatchOrdinal || 0, matches: result.matches || 0 });
    }
  });
  wc.on('enter-html-full-screen', () => { isHtmlFullscreen = true; updateBounds(); });
  wc.on('leave-html-full-screen', () => { isHtmlFullscreen = false; updateBounds(); });
  wc.setWindowOpenHandler(({ url }) => { createTab(url, tab.isPrivate); return { action: 'deny' }; });
  wc.on('will-navigate', (event, url) => { if (!/^https?:|^about:blank$/.test(url)) event.preventDefault(); });
  wc.session.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(['fullscreen', 'clipboard-sanitized-write'].includes(permission));
  });
  wc.on('context-menu', (_event, params) => {
    const items = [];
    if (params.linkURL) {
      items.push(
        { label: mt('openLink'), click: () => createTab(params.linkURL, tab.isPrivate) },
        { label: mt('copyLink'), click: () => clipboard.writeText(params.linkURL) },
        { type: 'separator' }
      );
    }
    if (params.mediaType === 'video') {
      items.push(
        { label: mt('pip'), click: () => {
          const target = params.frame || wc;
          target.executeJavaScript(`(async()=>{const v=document.querySelector('video');if(!v)return false;await v.requestPictureInPicture();return true})()`, true).then(ok => { if (!ok) win?.webContents.send('browser:pip-result', false); }).catch(() => win?.webContents.send('browser:pip-result', false));
        } },
        { type: 'separator' }
      );
    }
    if (params.selectionText) {
      const q = params.selectionText.trim().slice(0, 120);
      const shortQ = `${q.slice(0, 28)}${q.length > 28 ? '…' : ''}`;
      items.push(
        { label: mt('copy'), role: 'copy' },
        { label: mt('searchIn').replace('{q}', shortQ).replace('{e}', prefs.engine), click: () => createTab((engines[prefs.engine] || engines.DuckDuckGo)(q), tab.isPrivate) },
        { type: 'separator' }
      );
    }
    if (params.isEditable) {
      items.push(
        { label: mt('cut'), role: 'cut' },
        { label: mt('copy'), role: 'copy' },
        { label: mt('paste'), role: 'paste' },
        { type: 'separator' }
      );
    }
    items.push(
      { label: mt('back'), enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
      { label: mt('forward'), enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
      { label: mt('reload'), click: () => wc.reload() },
      { type: 'separator' },
      { label: mt('inspect'), click: () => wc.inspectElement(params.x, params.y) }
    );
    Menu.buildFromTemplate(items).popup({ window: win });
  });
}

function createTab(url = '', isPrivate = false) {
  const partition = isPrivate ? `temp:${profile.id}-private-${id()}` : (profile.guest ? `temp:guest-${profile.id}` : `persist:linbrowser-${profile.id}`);
  const ses = session.fromPartition(partition);
  installSession(ses);
  const view = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true } });
  const tab = { id: id(), title: isPrivate ? mt('privateTab') : mt('newTab'), url: '', favicon: '', view, pinned: false, group: '', isPrivate, loading: false, muted: false, zoom: 100 };
  tabs.push(tab); win.contentView.addChildView(view); selectTab(tab.id); attachEvents(tab); updateBounds();
  if (url) navigate(url);
  else view.webContents.loadURL('about:blank').catch(() => {});
  return tab;
}
function installSession(ses) {
  if (ses.__linInstalled) return;
  ses.__linInstalled = true;
  ses.webRequest.onBeforeRequest((details, callback) => {
    let host = '';
    try { host = new URL(details.url).hostname.toLowerCase(); } catch {}
    const blocked = prefs.blockAds && adHosts.some(domain => host === domain || host.endsWith(`.${domain}`));
    callback({ cancel: !!blocked });
  });
  ses.on('will-download', (_event, item) => {
    item.setSavePath(path.join(app.getPath('downloads'), item.getFilename()));
    const entry = { id: id(), name: item.getFilename(), path: path.join(app.getPath('downloads'), item.getFilename()), received: 0, total: item.getTotalBytes(), state: 'Загружается' };
    downloads.unshift(entry); sendState();
    item.on('updated', (_event, status) => { entry.received = item.getReceivedBytes(); entry.state = status === 'interrupted' ? 'Прервано' : 'Загружается'; sendState(); });
    item.once('done', (_event, status) => { entry.state = status === 'completed' ? 'Готово' : 'Ошибка'; sendState(); });
  });
}
function saveProfile() {
  if (profile.guest || !profileDb) return;
  try { fs.mkdirSync(profileDir, { recursive: true }); fs.writeFileSync(profileDb, JSON.stringify({ history, prefs, tabs: prefs.restore ? tabs.filter(t => !t.isPrivate).map(({ title, url, pinned, group }) => ({ title, url, pinned, group })) : [] })); } catch {}
}
function loadProfileData(target) {
  profile = target;
  history = []; prefs = defaultPrefs(); tabs = []; closedTabs = []; selectedId = undefined;
  if (target.guest) { profileDir = ''; profileDb = ''; return []; }
  profileDir = path.join(app.getPath('userData'), 'profiles', target.id);
  profileDb = path.join(profileDir, 'linbrowser.json');
  let data = null;
  try {
    if (fs.existsSync(profileDb)) data = JSON.parse(fs.readFileSync(profileDb));
    else if (target.id === 'default' && legacyDb && fs.existsSync(legacyDb)) { data = JSON.parse(fs.readFileSync(legacyDb)); fs.mkdirSync(profileDir, { recursive: true }); fs.copyFileSync(legacyDb, profileDb); }
  } catch {}
  if (!data) return [];
  history = data.history || []; prefs = { ...prefs, ...(data.prefs || {}) };
  if (prefs.home === 'lin://home') prefs.home = 'teos://home';
  return prefs.restore ? (data.tabs || []) : [];
}
function switchProfile(target) {
  if (!target || (!target.guest && !profiles.some(item => item.id === target.id))) return;
  saveProfile();
  for (const tab of tabs) { win.contentView.removeChildView(tab.view); tab.view.webContents.close(); }
  const restored = loadProfileData(target);
  if (restored.length) {
    for (const item of restored) createTab(item.url || '');
    restored.forEach((item, index) => { if (tabs[index]) { tabs[index].pinned = !!item.pinned; tabs[index].group = item.group || ''; } });
  } else createTab();
  sendState();
}
function selectTab(tabId) { const next = tabs.find(t => t.id === tabId); if (!next) return; selectedId = tabId; updateBounds(); sendState(); }
function closeTab(tabId) {
  const index = tabs.findIndex(t => t.id === tabId); if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  if (!tab.isPrivate && tab.url) {
    closedTabs.push({ url: tab.url, title: tab.title });
    closedTabs = closedTabs.slice(-20);
  }
  win.contentView.removeChildView(tab.view); tab.view.webContents.close();
  if (!tabs.length) createTab(); else if (selectedId === tabId) selectTab(tabs[Math.max(0, index - 1)].id);
  sendState();
}
function closeOtherTabs(keepId) {
  const toClose = tabs.filter(t => t.id !== keepId && !t.pinned);
  for (const tab of toClose) {
    if (!tab.isPrivate && tab.url) {
      closedTabs.push({ url: tab.url, title: tab.title });
      closedTabs = closedTabs.slice(-20);
    }
    win.contentView.removeChildView(tab.view);
    tab.view.webContents.close();
  }
  tabs = tabs.filter(t => t.id === keepId || t.pinned);
  selectTab(keepId);
}
function setTabZoom(tab, delta, reset = false) {
  if (!tab) return;
  const current = tab.view.webContents.getZoomFactor() || 1;
  const next = reset ? 1 : Math.max(0.5, Math.min(2.5, Math.round((current + delta) * 10) / 10));
  tab.view.webContents.setZoomFactor(next);
  tab.zoom = Math.round(next * 100);
  sendState();
}
function resolve(input) {
  const value = input.trim(); if (!value) return '';
  try { const u = new URL(value); if (['http:', 'https:'].includes(u.protocol)) return u.href; } catch {}
  if (!/\s/.test(value) && value.includes('.')) return `https://${value}`;
  return (engines[prefs.engine] || engines.DuckDuckGo)(value);
}
function navigate(input) {
  const tab = selected(); if (!tab) return;
  const raw = String(input || '').trim();
  const lower = raw.toLowerCase();
  if (['teos://credits', 'teos://about', 'teos://admin', 'teos://legacy', 'lin://legacy', 'teos://whats-new', 'teos://party', 'teos://barrel', 'teos://matrix', 'teos://crt', 'teos://gravity', 'teos://hack', 'teos://panic', 'teos://bsod', 'teos://linux-panic', 'teos://delete-system', 'teos://todo', 'teos://time', 'teos://sheet', 'teos://login', 'teos://modal', 'teos://loader', 'teos://say-yes'].includes(lower)) {
    const egg = lower.startsWith('lin://') ? lower.slice(6) : lower.slice(7);
    if (win && !win.isDestroyed()) win.webContents.send('browser:easter-egg', egg);
    return;
  }
  if (['teos://home', 'lin://home'].includes(lower)) {
    tab.view.webContents.stop();
    tab.url = ''; tab.title = 'Новая вкладка'; tab.favicon = ''; tab.loading = false;
    tab.view.webContents.loadURL('about:blank').catch(() => {});
    updateBounds(); sendState(); return;
  }
  const target = resolve(input);
  if (target) tab.view.webContents.loadURL(target).catch(() => {});
}
function createWindow(openInitialTab = true) {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 800,
    minHeight: 580,
    title: PRODUCT_NAME,
    backgroundColor: '#f2f4f7',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    ...(process.platform === 'darwin' ? { trafficLightPosition: { x: 16, y: 15 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('resize', updateBounds);
  win.webContents.on('did-finish-load', () => { updateBounds(); sendState(); });
  win.on('closed', () => { win = null; });
  if (openInitialTab) createTab();
}
app.whenReady().then(async () => {
  const saved = app.getPath('userData');
  try { fs.mkdirSync(saved, { recursive: true }); } catch {}
  for (const oldName of ['linOS Browser', 'linBrowser', 'linbrowser']) {
    const oldPath = path.join(app.getPath('appData'), oldName);
    if (!fs.existsSync(oldPath) || oldPath === saved) continue;
    try {
      fs.cpSync(oldPath, saved, { recursive: true, filter: source => {
        const stat = fs.statSync(source);
        return stat.isDirectory() || !fs.existsSync(path.join(saved, path.relative(oldPath, source)));
      } });
    } catch {}
  }
  accountFile = path.join(saved, 'account-session.enc');
  localAccountsFile = path.join(saved, 'accounts.json');
  await loadAccountSession();
  legacyDb = path.join(saved, 'linbrowser.json');
  const meta = path.join(saved, 'profiles.json');
  try { if (fs.existsSync(meta)) { const data = JSON.parse(fs.readFileSync(meta)); if (Array.isArray(data.profiles) && data.profiles.length) profiles = data.profiles; } } catch {}
  const restoredTabs = loadProfileData(profiles[0]);
  createWindow(!restoredTabs.length);
  if (restoredTabs.length) { for (const item of restoredTabs) createTab(item.url || ''); restoredTabs.forEach((item, index) => { if (tabs[index]) { tabs[index].pinned = !!item.pinned; tabs[index].group = item.group || ''; } }); }
  setInterval(saveProfile, 5000); app.on('before-quit', () => { saveProfile(); try { fs.writeFileSync(meta, JSON.stringify({ profiles })); } catch {} });
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.on('browser:command', (event, payload) => {
  if (event.sender !== win?.webContents || !payload || typeof payload.type !== 'string') return;
  const tab = selected();
  switch (payload.type) {
    case 'overlay-state': handleOverlayState(payload); break;
    case 'navigate': navigate(String(payload.value || '')); break;
    case 'new-tab': createTab(); break;
    case 'new-private': createTab('', true); break;
    case 'reopen-tab': { const last = closedTabs.pop(); if (last) createTab(last.url); sendState(); break; }
    case 'duplicate-tab': { const target = tabs.find(t => t.id === payload.id) || tab; if (target) createTab(target.url || '', target.isPrivate); break; }
    case 'close-other-tabs': { const targetId = payload.id || tab?.id; if (targetId) closeOtherTabs(targetId); break; }
    case 'toggle-mute': { const target = tabs.find(t => t.id === payload.id) || tab; if (target) { target.muted = !target.muted; target.view.webContents.setAudioMuted(target.muted); sendState(); } break; }
    case 'tab-context-menu': showTabContextMenu(payload.id); break;
    case 'picture-in-picture': { const wc = tab?.view.webContents; if (wc) wc.executeJavaScript(`(async()=>{const v=[...document.querySelectorAll('video')].filter(x=>x.readyState>0).sort((a,b)=>(b.videoWidth*b.videoHeight)-(a.videoWidth*a.videoHeight))[0];if(!v)return false;await v.requestPictureInPicture();return true})()`, true).then(ok => win?.webContents.send('browser:pip-result', !!ok)).catch(() => win?.webContents.send('browser:pip-result', false)); break; }
    case 'create-profile': { const name = String(payload.name || '').trim().slice(0, 32); if (name) { const item = { id: `profile-${id()}`, name }; profiles.push(item); try { fs.writeFileSync(path.join(app.getPath('userData'), 'profiles.json'), JSON.stringify({ profiles })); } catch {} switchProfile(item); } break; }
    case 'switch-profile': switchProfile(profiles.find(item => item.id === payload.id)); break;
    case 'guest-profile': switchProfile({ id: `guest-${id()}`, name: 'Гость', guest: true }); break;
    case 'select-tab': selectTab(payload.id); break;
    case 'close-tab': closeTab(payload.id); break;
    case 'back': {
      const nh = tab?.view.webContents.navigationHistory;
      if (nh?.canGoBack()) { nh.goBack(); }
      else if (tab?.url) { navigate('teos://home'); }
      sendState();
      break;
    }
    case 'forward': {
      const nh = tab?.view.webContents.navigationHistory;
      if (nh?.canGoForward()) { nh.goForward(); }
      sendState();
      break;
    }
    case 'reload': tab?.view.webContents.reload(); break;
    case 'stop': tab?.view.webContents.stop(); break;
    case 'home': navigate(prefs.home || 'teos://home'); break;
    case 'zoom-in': setTabZoom(tab, 0.1, false); break;
    case 'zoom-out': setTabZoom(tab, -0.1, false); break;
    case 'zoom-reset': setTabZoom(tab, 0, true); break;
    case 'find-in-page': {
      const text = String(payload.text || '');
      if (tab && tab.url && text) tab.view.webContents.findInPage(text, { forward: payload.forward !== false, findNext: !!payload.findNext });
      else if (tab) tab.view.webContents.stopFindInPage('clearSelection');
      break;
    }
    case 'stop-find': tab?.view.webContents.stopFindInPage('clearSelection'); break;
    case 'bookmark': event.sender.send('browser:bookmark-request', { title: tab?.title, url: tab?.url }); break;
    case 'prefs': { const { type, ...updates } = payload; prefs = { ...prefs, ...updates }; sendState(); break; }
    case 'account-register': handleAccountAction('register', payload, event.sender); break;
    case 'account-login': handleAccountAction('login', payload, event.sender); break;
    case 'account-local-register': handleLocalAccountAction('register', payload, event.sender); break;
    case 'account-local-login': handleLocalAccountAction('login', payload, event.sender); break;
    case 'unlock-material': verifyMaterialPassword(payload.password, event.sender); break;
    case 'account-verify': handleAccountAction('verify', payload, event.sender); break;
    case 'account-sync-get': handleAccountAction('sync-get', payload, event.sender); break;
    case 'account-sync-put': handleAccountAction('sync-put', payload, event.sender); break;
    case 'account-logout': handleAccountAction('logout', payload, event.sender); break;
    case 'clear-history': history = []; sendState(); break;
    case 'open-file': if (payload.path) shell.showItemInFolder(payload.path); break;
    case 'toggle-pin': { const target = tabs.find(t => t.id === payload.id) || tab; if (target) { target.pinned = !target.pinned; sendState(); } break; }
    case 'set-group': { const target = tabs.find(t => t.id === payload.id) || tab; if (target) { target.group = String(payload.value || '').trim().slice(0, 28); sendState(); } break; }
    case 'admin-panel': {
      if (win && !win.isDestroyed()) {
        dialog.showMessageBox(win, {
          type: 'warning',
          title: mt('adminTitle'),
          message: mt('adminMsg'),
          detail: mt('adminDetail'),
          buttons: ['OK']
        }).catch(() => {});
      }
      break;
    }
    case 'set-fullscreen': {
      if (win && !win.isDestroyed()) {
        win.setFullScreen(!!payload.value);
        updateBounds();
      }
      break;
    }
    case 'verify-admin-password': {
      const entered = Buffer.from(String(payload.password || ''), 'utf8');
      const expected = Buffer.from('TeOSBrowserPreview', 'utf8');
      const ok = entered.length === expected.length && timingSafeEqual(entered, expected);
      if (win && !win.isDestroyed()) win.webContents.send('browser:admin-unlock', { ok });
      break;
    }
    case 'set-spoof-platform': {
      const next = ['darwin', 'win32', 'linux'].includes(payload.value) ? payload.value : '';
      prefs.spoofPlatform = next;
      const chromeVer = process.versions.chrome || '136.0.0.0';
      const uaMap = {
        darwin: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36 TeOSBrowser/${packageInfo.version}`,
        win32: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36 TeOSBrowser/${packageInfo.version}`,
        linux: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36 TeOSBrowser/${packageInfo.version}`
      };
      const targetUa = next ? uaMap[next] : app.userAgentFallback;
      for (const t of tabs) {
        try { t.view.webContents.setUserAgent(targetUa); } catch {}
      }
      sendState();
      break;
    }
    case 'set-spoof-version': {
      const next = SPOOF_VERSIONS[payload.value] ? payload.value : '';
      prefs.spoofVersion = next;
      saveProfile();
      sendState();
      break;
    }
    case 'get-system-stats': {
      if (win && !win.isDestroyed()) {
        const metrics = app.getAppMetrics();
        const totalWorkingSetKB = metrics.reduce((sum, m) => sum + (m.memory?.workingSetSize || 0), 0);
        const totalCpuPct = metrics.reduce((sum, m) => sum + (m.cpu?.percentCPUUsage || 0), 0);
        const cpus = os.cpus() || [];
        win.webContents.send('browser:system-stats', {
          browserRamMB: Math.round(totalWorkingSetKB / 1024),
          processCount: metrics.length,
          browserCpuPct: Math.round(totalCpuPct * 10) / 10,
          tabCount: tabs.length,
          cpuModel: cpus[0]?.model?.trim() || 'Unknown CPU',
          cpuCores: cpus.length,
          totalMemGB: (os.totalmem() / (1024 ** 3)).toFixed(1),
          freeMemGB: (os.freemem() / (1024 ** 3)).toFixed(1),
          realPlatform: process.platform,
          arch: os.arch(),
          osRelease: os.release(),
          hostname: os.hostname(),
          electronVersion: process.versions.electron,
          chromeVersion: process.versions.chrome,
          nodeVersion: process.versions.node,
          spoofPlatform: prefs.spoofPlatform || ''
        });
      }
      break;
    }
  }
});
ipcMain.on('browser:bookmark-result', (event, bookmark) => { if (event.sender === win?.webContents && bookmark && /^https?:/.test(bookmark.url)) win.webContents.send('browser:bookmark-save', bookmark); });

const MEDIA_HOOK_SCRIPT = `(() => {
  if (window.__teosMediaHooked) return;
  window.__teosMediaHooked = true;
  const pool = window.__teosMediaPool = window.__teosMediaPool || new Set();
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(...args) {
    try { pool.add(this); } catch {}
    return origPlay.apply(this, args);
  };
  const OrigAudio = window.Audio;
  if (typeof OrigAudio === 'function') {
    window.Audio = new Proxy(OrigAudio, {
      construct(target, args, newTarget) {
        const inst = Reflect.construct(target, args, newTarget);
        try { pool.add(inst); } catch {}
        return inst;
      }
    });
  }
})()`;

const MEDIA_PROBE_SCRIPT = `(() => {
  try {
    const pool = window.__teosMediaPool ? [...window.__teosMediaPool] : [];
    const dom = [...document.querySelectorAll('video, audio')];
    const els = [...new Set([...pool, ...dom])];
    const playingEl = els.find(el => el && !el.paused && !el.ended && (el.readyState > 0 || el.currentTime > 0));
    const readyEl = playingEl || els.find(el => el && ((Number.isFinite(el.duration) && el.duration > 0) || el.readyState >= 2 || el.currentTime > 0));
    const ms = navigator.mediaSession && navigator.mediaSession.metadata;
    if (!readyEl && !(ms && ms.title)) return null;
    let cover = '';
    if (ms && Array.isArray(ms.artwork) && ms.artwork.length) {
      cover = ms.artwork[ms.artwork.length - 1].src || ms.artwork[0].src || '';
    }
    if (!cover && /youtube\\.com$/i.test(location.hostname)) {
      const v = new URLSearchParams(location.search).get('v');
      if (v) cover = 'https://i.ytimg.com/vi/' + encodeURIComponent(v) + '/hqdefault.jpg';
    }
    if (!cover) {
      const og = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
      if (og && og.content) cover = og.content;
    }
    const rawTitle = (ms && ms.title) || document.title.replace(/\\s*[-–|·]\\s*(YouTube|Spotify|SoundCloud|VK|Twitch).*$/i, '').trim() || location.hostname;
    const artist = (ms && (ms.artist || ms.album)) || location.hostname.replace(/^www\\./, '');
    const duration = readyEl && Number.isFinite(readyEl.duration) && readyEl.duration > 0 ? readyEl.duration : 0;
    const currentTime = readyEl && Number.isFinite(readyEl.currentTime) ? readyEl.currentTime : 0;
    const playing = readyEl ? (!readyEl.paused && !readyEl.ended) : (navigator.mediaSession && navigator.mediaSession.playbackState === 'playing');
    const muted = readyEl ? !!readyEl.muted : false;
    return {
      active: true,
      title: rawTitle,
      artist,
      cover,
      playing: !!playing,
      currentTime,
      duration,
      muted,
      isVideo: !!(readyEl && readyEl.tagName === 'VIDEO')
    };
  } catch { return null; }
})()`;

ipcMain.handle('media:state', async () => {
  const ordered = [
    ...tabs.filter(t => t.view?.webContents && !t.view.webContents.isDestroyed() && t.view.webContents.isCurrentlyAudible()),
    ...tabs.filter(t => t.id === selectedId),
    ...tabs
  ];
  const seen = new Set();
  let fallback = null;
  for (const t of ordered) {
    if (!t || seen.has(t.id) || !t.view?.webContents || t.view.webContents.isDestroyed()) continue;
    seen.add(t.id);
    const url = t.url || '';
    if (!/^https?:\/\//i.test(url)) continue;
    const isAudible = !!t.view.webContents.isCurrentlyAudible();
    const frames = t.view.webContents.mainFrame?.framesInSubtree || [t.view.webContents.mainFrame];
    for (const frame of frames) {
      if (!frame || frame.isDestroyed?.()) continue;
      try {
        const info = await frame.executeJavaScript(MEDIA_PROBE_SCRIPT, true);
        if (info && info.active) {
          const result = { ...info, tabId: t.id, tabTitle: t.title || '' };
          if (result.playing || isAudible) return result;
          if (!fallback) fallback = result;
        }
      } catch {}
    }
    if (isAudible) {
      let host = '';
      try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
      return {
        active: true,
        tabId: t.id,
        tabTitle: t.title || '',
        title: (t.title || host || 'Аудио во вкладке').replace(/\s*[-–|·]\s*(YouTube|Spotify|SoundCloud|VK|Twitch).*$/i, '').trim(),
        artist: host || 'Вкладка браузера',
        cover: '',
        playing: true,
        currentTime: 0,
        duration: 0,
        muted: !!t.view.webContents.isAudioMuted(),
        isVideo: false
      };
    }
  }
  return fallback || { active: false };
});

ipcMain.handle('media:control', async (_event, payload = {}) => {
  const { tabId, action, value } = payload || {};
  const tab = tabs.find(t => t.id === tabId) || tabs.find(t => t.view?.webContents?.isCurrentlyAudible?.()) || selected();
  if (!tab || !tab.view?.webContents || tab.view.webContents.isDestroyed()) return { ok: false };
  const safeVal = Number.isFinite(Number(value)) ? Number(value) : 0;
  const script = `(() => {
    const pool = window.__teosMediaPool ? [...window.__teosMediaPool] : [];
    const dom = [...document.querySelectorAll('video, audio')];
    const els = [...new Set([...pool, ...dom])];
    const el = els.find(e => e && !e.paused && !e.ended && (e.readyState > 0 || e.currentTime > 0))
      || els.find(e => e && ((Number.isFinite(e.duration) && e.duration > 0) || e.readyState >= 2 || e.currentTime > 0))
      || els[0];
    const act = ${JSON.stringify(action)};
    if (act === 'toggle') {
      if (el) { if (el.paused) el.play().catch(() => {}); else el.pause(); return true; }
      const btn = document.querySelector('[data-testid="control-button-playpause"], .ytp-play-button, .jp-pause, .jp-play, button[aria-label*="Play" i], button[aria-label*="Pause" i]');
      if (btn) { btn.click(); return true; }
      return false;
    }
    if (act === 'mute') {
      if (el) { el.muted = !el.muted; return true; }
      return false;
    }
    if (act === 'seek' && el && Number.isFinite(el.duration) && el.duration > 0) {
      el.currentTime = Math.max(0, Math.min(el.duration, ${safeVal} * el.duration));
      return true;
    }
    if (act === 'prev') {
      const btn = document.querySelector('.ytp-prev-button, [data-testid="control-button-skip-back"], button[aria-label*="Previous" i]');
      if (btn && btn.offsetParent !== null) { btn.click(); return true; }
      if (el) { el.currentTime = Math.max(0, (el.currentTime || 0) - 10); return true; }
      return false;
    }
    if (act === 'next') {
      const btn = document.querySelector('.ytp-next-button, [data-testid="control-button-skip-forward"], button[aria-label*="Next" i]');
      if (btn && btn.offsetParent !== null) { btn.click(); return true; }
      if (el && Number.isFinite(el.duration)) { el.currentTime = Math.min(el.duration, (el.currentTime || 0) + 10); return true; }
      return false;
    }
    return false;
  })()`;
  const frames = tab.view.webContents.mainFrame?.framesInSubtree || [tab.view.webContents.mainFrame];
  for (const frame of frames) {
    if (!frame || frame.isDestroyed?.()) continue;
    try {
      const handled = await frame.executeJavaScript(script, true);
      if (handled) return { ok: true, result: handled };
    } catch {}
  }
  if (action === 'mute') {
    const nextMuted = !tab.view.webContents.isAudioMuted();
    tab.view.webContents.setAudioMuted(nextMuted);
    tab.muted = nextMuted;
    sendState();
    return { ok: true, result: nextMuted };
  }
  return { ok: false };
});

ipcMain.handle('updates:check', async () => {
  const verInfo = effectiveVersionInfo();
  try {
    const res = await fetch('https://api.github.com/repos/teemofoxters/TeOS-Browser/releases/latest', {
      headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': `TeOS-Browser/${verInfo.semver}` }
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const data = await res.json();
    const latestTag = data.tag_name || 'v1.0.0';
    const latestName = data.name || latestTag;
    const cmp = compareSemver(verInfo.semver, latestTag);
    const status = cmp < 0 ? 'outdated' : cmp > 0 ? 'ahead' : 'latest';
    return {
      ok: true,
      status,
      currentDisplay: verInfo.display,
      currentSemver: verInfo.semver,
      latestTag,
      latestName,
      changelog: (data.body || '').trim(),
      url: data.html_url || 'https://github.com/teemofoxters/TeOS-Browser/releases'
    };
  } catch (err) {
    return { ok: false, status: 'error', error: err?.message || 'Network error', currentDisplay: verInfo.display, currentSemver: verInfo.semver };
  }
});

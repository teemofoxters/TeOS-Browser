const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const state = {
  tabs: [],
  selectedId: '',
  address: '',
  history: [],
  downloads: [],
  account: { authenticated: false },
  version: '0.8.5 SP1 Beta 2',
  releaseLabel: 'TeOS Browser 0.8.5 SP1 Beta 2',
  buildCodename: '',
  platform: '',
  zoom: 100,
  canReopen: false,
  prefs: {
    lang: 'ru',
    engine: 'DuckDuckGo',
    theme: 'blend',
    dark: false,
    home: 'teos://home',
    restore: true,
    accountServer: '',
    tileOrder: {},
    tileSizes: {},
    folders: {},
    hiddenTiles: {},
    customTiles: [],
    themeBackgrounds: {},
    tileAppearance: {},
    tileTargets: {},
    blockAds: true
  },
  profile: { id: 'default', name: 'Мой профиль', guest: false },
  profiles: []
};

const ALL_THEMES = ['windows8', 'windows8-reborn', 'classic', 'aero', 'fluent', 'mavericks', 'yosemite', 'macos9', 'ios7', 'ios26', 'blend', 'material'];
const THEME_TAB_LABELS = [
  ['windows8', '8 Classic'],
  ['windows8-reborn', '8 Reborn'],
  ['classic', 'Classic'],
  ['aero', 'Windows Aero'],
  ['fluent', 'Windows Fluent'],
  ['mavericks', 'OS X Mavericks'],
  ['yosemite', 'OS X Yosemite'],
  ['macos9', 'Mac OS 9'],
  ['ios7', 'iOS 7'],
  ['ios26', 'iOS 26'],
  ['blend', 'Light Design'],
  ['material', 'Material Design 3']
];

const styleData = [
  { id: 'windows8', name: '8 Classic', note: 'Классический Metro · тёмный экран «Пуск» и Charms Bar' },
  { id: 'windows8-reborn', name: '8 Reborn', note: 'Новая плиточная тема · боковой центр действий' },
  { id: 'classic', name: 'Classic · Windows', note: 'Ретро-окна · серые панели и меню «Пуск»' },
  { id: 'aero', name: 'Windows Aero', note: 'Стеклянные панели Vista/7 · мягкое сияние и стекло' },
  { id: 'fluent', name: 'Windows Fluent', note: 'Mica и Acrylic · чистый стиль Windows 11' },
  { id: 'mavericks', name: 'OS X Mavericks', note: 'Металлик и Aqua · классика OS X 10.9 и Dock' },
  { id: 'yosemite', name: 'OS X Yosemite', note: 'Матовая полупрозрачность · плоский OS X 10.10' },
  { id: 'macos9', name: 'Mac OS 9', note: 'Классический Platinum · полосатые заголовки' },
  { id: 'ios7', name: 'iOS 7', note: 'Bokeh-обои · плоские градиенты, Dock и Пункт управления' },
  { id: 'ios26', name: 'iOS 26 · Liquid Glass', note: 'Жидкое стекло · прозрачные иконки, блики и Dock' },
  { id: 'blend', name: 'Light Design', note: 'Светлая редакционная сетка · нефритовый акцент' },
  { id: 'material', name: 'Material Design 3 Expressive', note: 'Google M3 Expressive · живые формы, розовый акцент и Side Sheet' }
];

const blendTiles = [
  ['Важное', '✦', '#1d8cff', 'https://duckduckgo.com'],
  ['Работа', '▣', '#7856e8', 'https://duckduckgo.com/?q=работа'],
  ['Чтение', '▤', '#12a67a', 'https://duckduckgo.com/?q=чтение'],
  ['Открыть адрес', '↗', '#e48a24', '']
];
const materialTiles = [
  ['Поиск', '⌕', '#6750a4', 'https://www.google.com'],
  ['Почта', '✉', '#7d5260', 'https://mail.google.com'],
  ['Видео', '▷', '#b3261e', 'https://www.youtube.com'],
  ['Музыка', '♫', '#625b71', 'https://music.youtube.com'],
  ['Диск', '▣', '#386a20', 'https://drive.google.com'],
  ['Календарь', '▦', '#0061a4', 'https://calendar.google.com'],
  ['Заметки', '✎', '#8f4c00', 'https://keep.google.com'],
  ['Настройки', '⚙', '#6750a4', 'browser-settings']
];
const classicTiles = [
  ['Мой компьютер', '▣', '#3478b9', 'https://duckduckgo.com/?q=мой+компьютер'],
  ['Документы', '▤', '#d1a23b', 'https://drive.google.com'],
  ['Изображения', '▧', '#438c55', 'https://photos.google.com'],
  ['Интернет', 'e', '#2878bb', 'https://duckduckgo.com'],
  ['Медиаплеер', '▶', '#3479b8', 'https://www.youtube.com'],
  ['Настройки', '⚙', '#687b90', 'browser-settings']
];
const aeroTiles = [
  ['Поиск', '⌕', '#1c86d1', 'https://duckduckgo.com'],
  ['Почта', '✉', '#2493d6', 'https://mail.google.com'],
  ['Видео', '▷', '#2c7ac9', 'https://www.youtube.com'],
  ['Музыка', '♫', '#169873', 'https://open.spotify.com'],
  ['Фото', '▧', '#479c2e', 'https://photos.google.com'],
  ['Новости', '▥', '#3375a8', 'https://news.google.com'],
  ['Карты', '⌖', '#218b9b', 'https://maps.google.com'],
  ['Настройки', '⚙', '#506f8c', 'browser-settings']
];
const fluentTiles = [
  ['Поиск', '⌕', '#0067c0', 'https://duckduckgo.com'],
  ['Видео', '▷', '#c42b1c', 'https://www.youtube.com'],
  ['Почта', '✉', '#0078d4', 'https://outlook.live.com/mail'],
  ['Документы', '▤', '#185abd', 'https://drive.google.com'],
  ['Музыка', '♫', '#6b4fbb', 'https://open.spotify.com'],
  ['Заметки', '✎', '#0f7b0f', 'https://www.notion.so'],
  ['Карты', '⌖', '#038387', 'https://maps.google.com'],
  ['Настройки', '⚙', '#5c6b7a', 'browser-settings']
];
const mavericksTiles = [
  ['Safari Поиск', '◉', '#2185d0', 'https://duckduckgo.com'],
  ['Почта', '✉', '#3897f0', 'https://mail.google.com'],
  ['Карты', '⌖', '#6cb33e', 'https://maps.apple.com'],
  ['Календарь', '11', '#d9483b', 'https://calendar.google.com'],
  ['iTunes', '♫', '#9e47c9', 'https://music.apple.com'],
  ['Фото', '✿', '#e88b28', 'https://photos.google.com'],
  ['Видео', '▶', '#2e9bc9', 'https://www.youtube.com'],
  ['Настройки', '⚙', '#7b8590', 'browser-settings']
];
const yosemiteTiles = [
  ['Поиск', '◉', '#1a8cff', 'https://duckduckgo.com'],
  ['Почта', '✉', '#3198f5', 'https://mail.google.com'],
  ['Заметки', '▤', '#f4c430', 'https://keep.google.com'],
  ['Карты', '⌖', '#54c242', 'https://maps.apple.com'],
  ['Музыка', '♫', '#f5426c', 'https://music.apple.com'],
  ['Фото', '✿', '#ff7b3a', 'https://photos.google.com'],
  ['Видео', '▷', '#3bb4d8', 'https://www.youtube.com'],
  ['Настройки', '⚙', '#8b929a', 'browser-settings']
];
const macos9Tiles = [
  ['Macintosh HD', '▣', '#666699', 'https://drive.google.com'],
  ['Интернет', '◉', '#336699', 'https://duckduckgo.com'],
  ['Почта', '✉', '#4d79a8', 'https://mail.google.com'],
  ['QuickTime', '▶', '#2a75bb', 'https://www.youtube.com'],
  ['Блокнот', '▤', '#c8a848', 'https://keep.google.com'],
  ['Панель управления', '⚙', '#777788', 'browser-settings']
];
const metroTiles = [
  ['Store', '▣', '#0078d7', 'store apps', 1], ['Xbox', '◉', '#7cb900', 'games', 1], ['Фото', '▧', '#c2184b', 'photos', 2], ['Календарь', '▦', '#009b3a', 'calendar', 2, 'date'],
  ['Музыка', '♫', '#5725a8', 'music', 2], ['Карты', '⌖', '#5537a8', 'maps', 1], ['Интернет', 'e', '#0878d1', 'internet browser', 1], ['Сообщения', '▰', '#6639bd', 'messages', 2], ['Люди', '●', '#e34b19', 'people', 2],
  ['Видео', '▷', '#e34b19', 'video', 2], ['Почта', '✉', '#008a32', 'mail', 2], ['Погода', '☼', '#1689dc', 'weather', 2], ['Камера', '◉', '#bd1746', 'camera', 1], ['Финансы', '↗', '#008a3a', 'finance', 2], ['Проводник', '▤', '#ca4b1d', 'file manager', 1], ['Чтение', '▤', '#188b7d', 'reader', 1], ['Настройки', '⚙', '#176aa2', 'browser-settings', 2, 'settings']
];
const iosTiles = [
  ['Сообщения', '●', '#36cd54', 'messages'], ['Календарь', '11', '#fff', 'calendar'], ['Фото', '✿', '#f6f6f6', 'photos'], ['Камера', '◉', '#737b83', 'camera'],
  ['Погода', '☀', '#43a8eb', 'weather'], ['Часы', '◷', '#20252a', 'clock'], ['Карты', '⌖', '#8dc64a', 'maps'], ['Видео', '▶', '#46c5d9', 'video'],
  ['Заметки', '▤', '#ffd84b', 'notes'], ['Напоминания', '☷', '#fff', 'reminders'], ['Акции', '⌁', '#15191f', 'stocks'], ['Game Center', '●', '#e44da1', 'games'],
  ['Киоск', '▥', '#f1a940', 'news'], ['iTunes Store', '♫', '#ad38d3', 'music'], ['App Store', 'A', '#168de0', 'app store'], ['Passbook', '▰', '#51b65b', 'wallet'],
  ['Компас', '◉', '#111820', 'compass'], ['Настройки', '⚙', '#8d949b', 'browser-settings', 'settings']
];

const DIRECT_URL_THEMES = ['blend', 'material', 'classic', 'aero', 'fluent', 'mavericks', 'yosemite', 'macos9'];
const DOCK_THEMES = ['ios7', 'ios26', 'mavericks', 'yosemite'];

let shortcutTheme = 'windows8';
let wallpaperTheme = 'windows8';
let accountChallenge = '';
let accountSyncTimer = null;
let materialUnlocked = true;
let materialDeclined = false;
let pendingMaterialAction = null;
let pendingAppearanceUpload = null;
let pendingCustomUrlKey = '';
let pendingGroupTabId = '';
let editingFolderId = '';
let viewingFolderId = '';
let toastTimer = null;
let findBarOpen = false;
let lastOverlayActive = false;
let lastTopInset = 0;

const serviceChoices = {
  music: [['Spotify', 'https://open.spotify.com'], ['YouTube Music', 'https://music.youtube.com'], ['Apple Music', 'https://music.apple.com'], ['SoundCloud', 'https://soundcloud.com'], ['Deezer', 'https://www.deezer.com']],
  store: [['Microsoft Store', 'https://apps.microsoft.com'], ['Mac App Store', 'https://apps.apple.com/mac'], ['Google Play', 'https://play.google.com/store'], ['Product Hunt', 'https://www.producthunt.com']],
  xbox: [['Xbox', 'https://www.xbox.com'], ['Steam', 'https://store.steampowered.com'], ['GOG', 'https://www.gog.com'], ['Epic Games Store', 'https://store.epicgames.com']],
  games: [['Steam', 'https://store.steampowered.com'], ['Xbox', 'https://www.xbox.com'], ['GOG', 'https://www.gog.com'], ['Twitch', 'https://www.twitch.tv']],
  photos: [['Google Photos', 'https://photos.google.com'], ['iCloud Photos', 'https://www.icloud.com/photos'], ['Flickr', 'https://www.flickr.com'], ['Unsplash', 'https://unsplash.com']],
  calendar: [['Google Calendar', 'https://calendar.google.com'], ['Outlook Calendar', 'https://outlook.live.com/calendar'], ['Proton Calendar', 'https://calendar.proton.me'], ['iCloud Calendar', 'https://www.icloud.com/calendar']],
  maps: [['Google Maps', 'https://maps.google.com'], ['Apple Maps', 'https://maps.apple.com'], ['OpenStreetMap', 'https://www.openstreetmap.org'], ['MapQuest', 'https://www.mapquest.com']],
  internet: [['DuckDuckGo', 'https://duckduckgo.com'], ['Google', 'https://google.com'], ['Bing', 'https://bing.com'], ['Brave Search', 'https://search.brave.com']],
  messages: [['WhatsApp', 'https://web.whatsapp.com'], ['Telegram', 'https://web.telegram.org'], ['Messenger', 'https://www.messenger.com'], ['Discord', 'https://discord.com/app']],
  people: [['LinkedIn', 'https://www.linkedin.com'], ['Facebook', 'https://www.facebook.com'], ['Reddit', 'https://www.reddit.com'], ['Discord', 'https://discord.com/app']],
  video: [['YouTube', 'https://www.youtube.com'], ['Netflix', 'https://www.netflix.com'], ['Vimeo', 'https://vimeo.com'], ['Twitch', 'https://www.twitch.tv']],
  mail: [['Gmail', 'https://mail.google.com'], ['Outlook', 'https://outlook.live.com/mail'], ['Proton Mail', 'https://mail.proton.me'], ['Yahoo Mail', 'https://mail.yahoo.com']],
  weather: [['Weather.com', 'https://weather.com'], ['AccuWeather', 'https://www.accuweather.com'], ['Yr', 'https://www.yr.no'], ['Windy', 'https://www.windy.com']],
  camera: [['Photopea', 'https://www.photopea.com'], ['Canva', 'https://www.canva.com'], ['Unsplash', 'https://unsplash.com'], ['Google Photos', 'https://photos.google.com']],
  finance: [['Google Finance', 'https://www.google.com/finance'], ['Yahoo Finance', 'https://finance.yahoo.com'], ['TradingView', 'https://www.tradingview.com'], ['MarketWatch', 'https://www.marketwatch.com']],
  'file manager': [['Google Drive', 'https://drive.google.com'], ['OneDrive', 'https://onedrive.live.com'], ['Dropbox', 'https://www.dropbox.com'], ['iCloud Drive', 'https://www.icloud.com/iclouddrive']],
  reader: [['Pocket', 'https://getpocket.com'], ['Medium', 'https://medium.com'], ['Instapaper', 'https://www.instapaper.com'], ['Readwise Reader', 'https://read.readwise.io']],
  notes: [['Google Keep', 'https://keep.google.com'], ['OneNote', 'https://www.onenote.com'], ['Notion', 'https://www.notion.so'], ['Simplenote', 'https://app.simplenote.com']],
  reminders: [['Microsoft To Do', 'https://to-do.office.com'], ['Todoist', 'https://todoist.com'], ['TickTick', 'https://ticktick.com'], ['Google Tasks', 'https://tasks.google.com']],
  stocks: [['Yahoo Finance', 'https://finance.yahoo.com'], ['Google Finance', 'https://www.google.com/finance'], ['TradingView', 'https://www.tradingview.com'], ['MarketWatch', 'https://www.marketwatch.com']],
  news: [['Google News', 'https://news.google.com'], ['Apple News', 'https://www.apple.com/apple-news/'], ['BBC News', 'https://www.bbc.com/news'], ['Reuters', 'https://www.reuters.com']],
  appstore: [['Mac App Store', 'https://apps.apple.com/mac'], ['Microsoft Store', 'https://apps.microsoft.com'], ['Google Play', 'https://play.google.com/store'], ['Product Hunt', 'https://www.producthunt.com']],
  wallet: [['PayPal', 'https://www.paypal.com'], ['Google Wallet', 'https://wallet.google.com'], ['Wise', 'https://wise.com'], ['Apple Wallet', 'https://www.apple.com/apple-pay/']],
  compass: [['Google Maps', 'https://maps.google.com'], ['Apple Maps', 'https://maps.apple.com'], ['OpenStreetMap', 'https://www.openstreetmap.org'], ['Komoot', 'https://www.komoot.com']],
  clock: [['Time.is', 'https://time.is'], ['Time and Date', 'https://www.timeanddate.com'], ['World Time Buddy', 'https://www.worldtimebuddy.com'], ['Google', 'https://google.com/search?q=time']],
  settings: [['Настройки TeOS Browser', 'browser-settings']]
};

function send(type, value) { window.lin.command(type, value); }
function tr(key, vars = {}) { return window.TEOS_I18N ? window.TEOS_I18N.t(state.prefs.lang || 'ru', key, vars) : key; }
function currentLocale() { return tr('locale') || 'ru'; }
function applyI18n() {
  const lang = state.prefs.lang || 'ru';
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach(el => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
  $$('[data-i18n-title]').forEach(el => { el.title = tr(el.dataset.i18nTitle); });
  if ($('#language')) $('#language').value = lang;
}
function esc(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function validColor(value, fallback) { return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback; }
function validImage(value) { return typeof value === 'string' && /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : ''; }
function isHomeUrl(url) { return !url || url === 'about:blank' || url === 'teos://home' || url === 'lin://home'; }
function modKey() { return state.platform === 'darwin' ? '⌘' : 'Ctrl+'; }

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2200);
}

/* ===== Overlay & WebContentsView Coordinator ===== */
function hasActiveOverlay() {
  const anyDialog = $$('dialog').some(d => d.open);
  const menuOpen = !$('#themeMenu').classList.contains('hidden');
  const panelOpen = !$('#panel').classList.contains('hidden');
  return anyDialog || menuOpen || panelOpen;
}

function syncOverlayState() {
  const active = hasActiveOverlay();
  const topInset = findBarOpen ? 44 : 0;
  document.body.classList.toggle('overlay-open', active);
  if (!active) {
    $('#pageBackdrop').classList.add('hidden');
    $('#pageBackdrop').style.backgroundImage = '';
  }
  if (active !== lastOverlayActive || topInset !== lastTopInset) {
    lastOverlayActive = active;
    lastTopInset = topInset;
    send('overlay-state', { active, topInset });
  }
}

function openDialog(dialog) {
  if (!dialog) return;
  closeThemeMenu(false);
  if (!dialog.open) dialog.showModal();
  syncOverlayState();
}

function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
  syncOverlayState();
}

window.lin.onPageSnapshot(dataUrl => {
  const backdrop = $('#pageBackdrop');
  if (dataUrl && hasActiveOverlay()) {
    backdrop.style.backgroundImage = `url("${dataUrl}")`;
    backdrop.classList.remove('hidden');
  } else {
    backdrop.classList.add('hidden');
    backdrop.style.backgroundImage = '';
  }
});

/* ===== Theme Application ===== */
function applyTheme() {
  const theme = ALL_THEMES.includes(state.prefs.theme) ? state.prefs.theme : 'blend';
  document.body.dataset.theme = theme;
  document.body.classList.toggle('dark', !!state.prefs.dark);
  document.body.classList.remove(...ALL_THEMES);
  document.body.classList.add(theme);
  if (state.platform) {
    document.body.classList.remove('platform-darwin', 'platform-win32', 'platform-linux');
    document.body.classList.add(`platform-${state.platform}`);
  }
  const wallpaper = state.prefs.themeBackgrounds?.[theme] || {};
  const color = validColor(wallpaper.color, '');
  const image = validImage(wallpaper.image);
  document.body.classList.toggle('has-custom-wallpaper', !!(color || image));
  document.body.style.backgroundColor = color || '';
  document.body.style.backgroundImage = image ? `url("${image}")` : color ? 'none' : '';
  document.body.style.backgroundSize = image ? 'cover' : '';
  document.body.style.backgroundPosition = image ? 'center' : '';
  document.body.style.backgroundAttachment = image ? 'fixed' : '';
}

/* ===== Tabs & Toolbar ===== */
function renderTabs() {
  $('#tabs').innerHTML = state.tabs.map(tab => {
    const active = tab.id === state.selectedId;
    const icon = tab.loading
      ? '<span class="tab-spinner" aria-hidden="true"></span>'
      : tab.favicon
        ? `<img class="tab-favicon" src="${esc(tab.favicon)}" alt="">`
        : `<span class="tab-glyph">${tab.isPrivate ? '◉' : '◇'}</span>`;
    const badges = `${tab.pinned ? '<span class="tab-pin" title="Закреплена">◆</span>' : ''}${tab.muted ? '<span class="tab-muted" title="Звук выключен">✕♪</span>' : ''}`;
    const groupPill = tab.group ? `<span class="tab-group-pill">${esc(tab.group)}</span>` : '';
    return `<button class="tab ${active ? 'active' : ''} ${tab.pinned ? 'pinned' : ''} ${tab.isPrivate ? 'private' : ''}" data-id="${esc(tab.id)}" role="tab" title="${esc(tab.title || 'Новая вкладка')}">${icon}${badges}${groupPill}<span class="title">${esc(tab.title || 'Новая вкладка')}</span><span class="close" data-close="${esc(tab.id)}" aria-label="Закрыть">×</span></button>`;
  }).join('');
}

function pageRow(item, kind = '') {
  return `<div class="pageRow" data-url="${esc(item.url)}" ${kind ? `data-kind="${kind}"` : ''}><span class="rowglyph">◉</span><div class="rowtext"><div class="rowtitle">${esc(item.title || item.name || 'Страница')}</div><div class="rowurl">${esc(item.url || item.path || '')}</div></div></div>`;
}

function baseTilesForTheme(theme) {
  if (theme === 'windows8' || theme === 'windows8-reborn') return metroTiles;
  if (theme === 'classic') return classicTiles;
  if (theme === 'aero') return aeroTiles;
  if (theme === 'fluent') return fluentTiles;
  if (theme === 'mavericks') return mavericksTiles;
  if (theme === 'yosemite') return yosemiteTiles;
  if (theme === 'macos9') return macos9Tiles;
  if (theme === 'ios7' || theme === 'ios26') return iosTiles;
  if (theme === 'material') return materialTiles;
  return blendTiles;
}

function tilesForTheme(theme, includeHidden = false) {
  const base = baseTilesForTheme(theme).map((item, index) => ({ item, key: `${theme}-${index}`, custom: false, index }));
  const custom = (state.prefs.customTiles || []).filter(tile => tile.theme === theme).map(tile => ({
    item: [tile.label, tile.icon || '✦', tile.color || '#6750a4', tile.url, tile.wide ? 2 : 1],
    key: `custom-${tile.id}`,
    custom: true,
    record: tile
  }));
  const all = [...base, ...custom];
  const order = state.prefs.tileOrder?.[theme] || [];
  const sorted = all.sort((a, b) => {
    const ai = order.indexOf(a.key);
    const bi = order.indexOf(b.key);
    return (ai < 0 ? 9999 : ai) - (bi < 0 ? 9999 : bi);
  });
  const hidden = state.prefs.hiddenTiles?.[theme] || [];
  return includeHidden ? sorted : sorted.filter(entry => !hidden.includes(entry.key));
}

function tileSizeFor(theme, key, defaultWidth = 1) {
  const saved = state.prefs.tileSizes?.[theme]?.[key] || {};
  return { w: saved.w === 2 ? 2 : saved.w === 1 ? 1 : defaultWidth === 2 ? 2 : 1, h: saved.h === 2 ? 2 : 1 };
}

function supportsFolders(theme = state.prefs.theme) { return theme === 'ios7' || theme === 'ios26'; }

function foldersFor(theme = state.prefs.theme) {
  return Array.isArray(state.prefs.folders?.[theme])
    ? state.prefs.folders[theme].filter(folder => folder && typeof folder.id === 'string' && typeof folder.name === 'string' && Array.isArray(folder.items)).map(folder => ({ ...folder, items: folder.items.filter(ref => typeof ref === 'string') }))
    : [];
}

function folderedItems(theme = state.prefs.theme, exceptId = '') {
  return new Set(foldersFor(theme).filter(folder => folder.id !== exceptId).flatMap(folder => folder.items));
}

function tileTarget(theme, entry) {
  const { item, key, custom, record } = entry;
  const query = item[3];
  if (query === 'browser-settings') return '';
  const fallback = custom ? record.url : DIRECT_URL_THEMES.includes(theme) ? query : `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
  return state.prefs.tileTargets?.[key] || fallback;
}

function resolveFolderItem(theme, ref) {
  if (typeof ref !== 'string') return null;
  if (ref.startsWith('app:')) {
    const entry = tilesForTheme(theme, true).find(tile => tile.key === ref.slice(4));
    if (!entry) return null;
    return { kind: 'app', ref, label: entry.item[0], glyph: entry.item[1], url: tileTarget(theme, entry), action: entry.item[3] === 'browser-settings' ? 'browser-settings' : '' };
  }
  if (ref.startsWith('bookmark:')) {
    const url = ref.slice(9);
    const item = readBookmarks().find(bookmark => bookmark.url === url);
    return item ? { kind: 'bookmark', ref, label: item.title || item.url, glyph: '☆', url: item.url, action: '' } : null;
  }
  return null;
}

function folderTileMarkup(theme, folder) {
  const preview = (folder.items || []).map(ref => resolveFolderItem(theme, ref)).filter(Boolean).slice(0, 4);
  return `<button class="tile folder-tile" data-folder-id="${esc(folder.id)}"><span class="glyph folder-preview">${preview.map(item => `<span>${esc(item.glyph || '•')}</span>`).join('') || '<span>＋</span>'}</span><span class="label">${esc(folder.name)}</span></button>`;
}

/* ===== Home Page ===== */
function renderHome() {
  const date = new Date();
  $('#today').textContent = new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  const mode = state.prefs.theme;
  const assigned = folderedItems(mode);
  const selectedTiles = tilesForTheme(mode).filter(entry => !supportsFolders(mode) || !assigned.has(`app:${entry.key}`));

  const heroMeta = {
    windows8: { title: state.prefs.lang === 'ru' ? 'Пуск' : state.prefs.lang === 'uk' ? 'Пуск' : state.prefs.lang === 'zh' ? '开始' : state.prefs.lang === 'ja' ? 'スタート' : 'Start', sub: '', chip: true, mark: false },
    'windows8-reborn': { title: '8 Reborn', sub: tr('welcomeSubtitle'), chip: true, mark: false },
    classic: { title: 'Windows Classic', sub: tr('welcomeSubtitle'), chip: false, mark: true },
    aero: { title: 'Windows Aero', sub: tr('welcomeSubtitle'), chip: true, mark: false },
    fluent: { title: 'TeOS Fluent', sub: tr('welcomeSubtitle'), chip: true, mark: false },
    mavericks: { title: 'OS X Mavericks', sub: tr('welcomeSubtitle'), chip: false, mark: true },
    yosemite: { title: 'OS X Yosemite', sub: tr('welcomeSubtitle'), chip: false, mark: false },
    macos9: { title: 'Mac OS 9', sub: tr('welcomeSubtitle'), chip: false, mark: true },
    ios7: { title: state.productName || 'TeOS Browser', sub: tr('welcomeSubtitle'), chip: false, mark: false },
    ios26: { title: 'TeOS · Liquid Glass', sub: tr('welcomeSubtitle'), chip: false, mark: false },
    material: { title: 'Material 3 Expressive', sub: tr('welcomeSubtitle'), chip: true, mark: false }
  }[mode];

  if (heroMeta) {
    $('#homeTitle').textContent = heroMeta.title;
    $('#homeSubtitle').textContent = heroMeta.sub;
    $('.profile-chip').hidden = !heroMeta.chip;
    $('.linmark').hidden = !heroMeta.mark;
  } else {
    $('#homeTitle').innerHTML = esc(tr('welcomeTitle', { product: state.productName || 'TeOS Browser' })).replaceAll('\n', '<br>');
    $('#homeSubtitle').textContent = tr('welcomeSubtitle');
    $('.profile-chip').hidden = true;
    $('.linmark').hidden = false;
  }
  const avatarText = (state.account?.nickname || state.profile?.name || 'T').slice(0, 1).toUpperCase();
  const profileLabel = state.account?.nickname || state.profile?.name || tr('myProfile');
  $('.profile-chip .profile-avatar').textContent = avatarText;
  $('.profile-chip span:last-child').textContent = profileLabel;

  $('#tiles').className = `tiles ${mode}-tiles`;
  $('#tiles').innerHTML = selectedTiles.map((entry, index) => {
    const { item, key, custom } = entry;
    const [label, glyph, color, query, span, dateTile] = item;
    const isSettings = query === 'browser-settings';
    const target = tileTarget(mode, entry);
    const appearance = state.prefs.tileAppearance?.[key] || {};
    const bgColor = validColor(appearance.color, color);
    const bgImage = validImage(appearance.backgroundImage);
    const iconImage = validImage(appearance.iconImage);
    const iconSize = ['small', 'medium', 'large'].includes(appearance.iconSize) ? appearance.iconSize : 'medium';
    const iconShape = ['auto', 'circle', 'squircle', 'pill', 'leaf', 'cookie', 'arch'].includes(appearance.iconShape) ? appearance.iconShape : 'auto';
    const tileSize = tileSizeFor(mode, key, span === 2 ? 2 : 1);
    const classes = [tileSize.w === 2 ? 'wide' : '', dateTile === 'date' ? 'live-date' : '', bgImage ? 'has-tile-background' : '', iconImage ? 'has-custom-icon' : ''].filter(Boolean).join(' ');
    const shownGlyph = dateTile === 'date'
      ? `<span class="date-number">${date.getDate()}</span><span class="date-weekday">${new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(date)}</span>`
      : esc(glyph);
    const iconContent = iconImage ? `<img class="custom-app-icon" src="${iconImage}" alt="">` : shownGlyph;
    return `<button class="tile ${classes}" draggable="true" style="--tile-accent:${color};--tile-custom-bg:${bgColor};--tile-background-image:${bgImage ? `url('${bgImage}')` : 'none'};--tile-index:${index};grid-column:span ${tileSize.w};grid-row:span ${tileSize.h}" ${isSettings ? 'data-action="browser-settings"' : ''} ${custom ? 'data-custom-tile="true"' : ''} data-tile-key="${key}" data-tile-height="${tileSize.h}" data-icon-size="${iconSize}" data-icon-shape="${iconShape}" data-tile="${esc(isSettings ? '' : target)}"><span class="glyph">${iconContent}</span><span class="label">${esc(label)}</span></button>`;
  }).join('') + foldersFor(mode).map(folder => folderTileMarkup(mode, folder)).join('') + `<button class="tile create-tile" data-action="create-tile" data-tile=""><span class="glyph">＋</span><span class="label">${esc(tr('customTile'))}</span></button>`;

  $('#folderToolbar').hidden = !supportsFolders(mode);

  const showDock = DOCK_THEMES.includes(mode);
  const dockCount = mode === 'ios7' ? 4 : 5;
  const dock = showDock ? tilesForTheme(mode).filter(entry => !entry.custom && !assigned.has(`app:${entry.key}`)).slice(0, dockCount) : [];
  $('#iosDock').classList.toggle('visible', showDock);
  $('#iosDock').innerHTML = dock.map(entry => {
    const { item, key } = entry;
    const [label, glyph, color, query] = item;
    const isSettings = query === 'browser-settings';
    const appearance = state.prefs.tileAppearance?.[key] || {};
    const bgColor = validColor(appearance.color, color);
    const bgImage = validImage(appearance.backgroundImage);
    const iconImage = validImage(appearance.iconImage);
    const target = tileTarget(mode, entry);
    return `<button class="tile dock-tile ${bgImage ? 'has-tile-background' : ''} ${iconImage ? 'has-custom-icon' : ''}" style="--tile-accent:${color};--tile-custom-bg:${bgColor};--tile-background-image:${bgImage ? `url('${bgImage}')` : 'none'}" ${isSettings ? 'data-action="browser-settings"' : ''} data-tile="${esc(isSettings ? '' : target)}"><span class="glyph">${iconImage ? `<img class="custom-app-icon" src="${iconImage}" alt="">` : esc(glyph)}</span><span class="label">${esc(label)}</span></button>`;
  }).join('');

  $('#frequent').innerHTML = state.history.slice(0, 6).map(item => pageRow(item, 'history')).join('') || `<div class="pageRow"><span class="rowurl">${esc(tr('emptyHistoryHint'))}</span></div>`;
  const list = readBookmarks();
  const ungroupedBookmarks = list.filter(item => !supportsFolders(mode) || !assigned.has(`bookmark:${item.url}`));
  $('#saved').innerHTML = ungroupedBookmarks.slice(0, 8).map(item => pageRow(item, 'bookmark')).join('') || `<div class="pageRow"><span class="rowurl">${esc(tr('emptyBookmarksHint'))}</span></div>`;
}

/* ===== Theme-Authentic Browser Menu (Side Drawers & Popovers) ===== */
function renderThemeMenu() {
  const menu = $('#themeMenu');
  const theme = state.prefs.theme;
  const k = modKey();
  const zoom = state.zoom || 100;
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit' }).format(now);
  const dateStr = new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const profileName = state.account?.nickname || state.profile?.name || tr('myProfile');
  const ver = state.version || '0.8.5 SP1 Beta 2';

  const zoomControls = `
    <div class="menu-zoom-row">
      <span class="menu-zoom-label">${esc(tr('zoomLabel'))}</span>
      <div class="menu-zoom-btns">
        <button type="button" data-menu-action="zoom-out">−</button>
        <button type="button" data-menu-action="zoom-reset">${zoom}%</button>
        <button type="button" data-menu-action="zoom-in">＋</button>
      </div>
    </div>`;

  const mainItems = [
    { action: 'new-tab', icon: '＋', label: tr('newTab'), key: `${k}T` },
    { action: 'new-private', icon: '◉', label: tr('privateTab'), key: `⇧${k}N` },
    { action: 'reopen-tab', icon: '↺', label: tr('menuReopen'), key: `⇧${k}T`, disabled: !state.canReopen },
    { sep: true },
    { action: 'tab-search', icon: '⌕', label: tr('menuTabSearch'), key: '' },
    { action: 'find', icon: 'Aa', label: tr('menuFind'), key: `${k}F` },
    { sep: true },
    { action: 'bookmarks', icon: '▤', label: tr('bookmarks'), key: `${k}B` },
    { action: 'history', icon: '◷', label: tr('history'), key: `${k}H` },
    { action: 'downloads', icon: '↓', label: tr('downloads'), key: `${k}J` },
    { action: 'pip', icon: '▣', label: tr('pip'), key: '' },
    { sep: true },
    { action: 'profiles', icon: '●', label: `${tr('profilePrefix')}: ${profileName}`, key: '' },
    { action: 'settings', icon: '⚙', label: tr('settings'), key: `${k},` },
    { action: 'about', icon: 'ℹ', label: tr('menuAbout', { version: ver }), key: '' }
  ];

  const renderItem = item => item.sep
    ? '<div class="menu-sep"></div>'
    : `<button type="button" class="menu-item" data-menu-action="${item.action}" ${item.disabled ? 'disabled' : ''}><span class="menu-icon">${item.icon}</span><span class="menu-label">${esc(item.label)}</span>${item.key ? `<kbd class="menu-key">${esc(item.key)}</kbd>` : ''}</button>`;

  if (theme === 'windows8') {
    menu.innerHTML = `
      <div class="charms-clock">
        <div class="charms-time">${esc(timeStr)}</div>
        <div class="charms-date">${esc(dateStr)}</div>
        <div class="charms-ver">TeOS ${esc(ver)}</div>
      </div>
      <div class="charms-rail">
        <div class="menu-header"><span>${esc(tr('charmsTitle'))}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
        <div class="menu-list">${mainItems.map(renderItem).join('')}</div>
        ${zoomControls}
      </div>`;
  } else if (theme === 'classic') {
    menu.innerHTML = `
      <div class="classic-start-layout">
        <div class="classic-start-banner"><span>TeOS Browser <b>${esc(ver)}</b></span></div>
        <div class="classic-start-body">
          <div class="menu-list">${mainItems.map(renderItem).join('')}</div>
          ${zoomControls}
        </div>
      </div>`;
  } else if (theme === 'aero') {
    const leftItems = mainItems.slice(0, 7);
    const rightItems = mainItems.slice(7);
    menu.innerHTML = `
      <div class="aero-menu-shell">
        <div class="aero-menu-left">
          <div class="menu-list">${leftItems.map(renderItem).join('')}</div>
          ${zoomControls}
        </div>
        <div class="aero-menu-right">
          <div class="aero-user-badge"><span class="profile-avatar">${esc(profileName.slice(0, 1).toUpperCase())}</span><span>${esc(profileName)}</span></div>
          <div class="menu-list">${rightItems.map(renderItem).join('')}</div>
        </div>
      </div>`;
  } else if (theme === 'fluent') {
    menu.innerHTML = `
      <div class="menu-header"><span>TeOS Browser</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
      <div class="fluent-quick-grid">
        <button type="button" data-menu-action="new-tab"><span>＋</span><small>${esc(tr('newTab'))}</small></button>
        <button type="button" data-menu-action="new-private"><span>◉</span><small>${esc(tr('privateBadge'))}</small></button>
        <button type="button" data-menu-action="bookmarks"><span>▤</span><small>${esc(tr('bookmarks'))}</small></button>
        <button type="button" data-menu-action="settings"><span>⚙</span><small>${esc(tr('settings'))}</small></button>
      </div>
      ${zoomControls}
      <div class="menu-list">${mainItems.slice(2).map(renderItem).join('')}</div>`;
  } else if (theme === 'material') {
    menu.innerHTML = `
      <div class="menu-header"><span>${esc(tr('navTitle'))}</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
      <div class="md3-drawer-cta-wrap">
        <button type="button" class="md3-expressive-cta" data-menu-action="new-tab"><span>＋</span><span>${esc(tr('newTab'))}</span></button>
      </div>
      <div class="menu-list">${mainItems.slice(1).map(renderItem).join('')}</div>
      ${zoomControls}`;
  } else if (theme === 'ios7') {
    menu.innerHTML = `
      <div class="menu-header"><span>${esc(tr('ccTitle'))}</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
      <div class="ios7-cc-toggles">
        <button type="button" class="ios7-cc-circle" data-menu-action="new-tab" title="${esc(tr('newTab'))}">＋</button>
        <button type="button" class="ios7-cc-circle" data-menu-action="new-private" title="${esc(tr('privateTab'))}">◉</button>
        <button type="button" class="ios7-cc-circle" data-menu-action="bookmarks" title="${esc(tr('bookmarks'))}">☆</button>
        <button type="button" class="ios7-cc-circle" data-menu-action="pip" title="${esc(tr('pip'))}">▣</button>
        <button type="button" class="ios7-cc-circle" data-menu-action="settings" title="${esc(tr('settings'))}">⚙</button>
      </div>
      <div class="menu-list">${mainItems.map(renderItem).join('')}</div>
      ${zoomControls}`;
  } else {
    const titleByTheme = {
      ios26: tr('ccTitle'),
      'windows8-reborn': tr('actionCenterTitle'),
      mavericks: 'TeOS Browser',
      yosemite: 'TeOS Browser',
      macos9: 'TeOS',
      blend: 'TeOS Browser'
    };
    menu.innerHTML = `
      <div class="menu-header"><span>${esc(titleByTheme[theme] || tr('menuTitle'))}</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
      <div class="menu-list">${mainItems.map(renderItem).join('')}</div>
      ${zoomControls}`;
  }
}

function openThemeMenu() {
  closePanel(false);
  renderThemeMenu();
  $('#menuBackdrop').classList.remove('hidden');
  $('#themeMenu').classList.remove('hidden');
  requestAnimationFrame(() => $('#themeMenu').classList.add('open'));
  syncOverlayState();
}

function closeThemeMenu(sync = true) {
  $('#themeMenu').classList.remove('open');
  $('#themeMenu').classList.add('hidden');
  $('#menuBackdrop').classList.add('hidden');
  if (sync) syncOverlayState();
}

function toggleThemeMenu() {
  if ($('#themeMenu').classList.contains('hidden')) openThemeMenu();
  else closeThemeMenu();
}

/* ===== Find In Page ===== */
function openFindBar() {
  closeThemeMenu();
  findBarOpen = true;
  $('#findBar').classList.remove('hidden');
  $('#findCount').textContent = '0 / 0';
  syncOverlayState();
  $('#findInput').focus();
  $('#findInput').select();
  if ($('#findInput').value) send('find-in-page', { text: $('#findInput').value, forward: true, findNext: false });
}

function closeFindBar() {
  if (!findBarOpen) return;
  findBarOpen = false;
  $('#findBar').classList.add('hidden');
  $('#findCount').textContent = '0 / 0';
  send('stop-find');
  syncOverlayState();
}

window.lin.onFindResult(res => {
  if (!findBarOpen) return;
  const total = res?.matches || 0;
  const current = total ? (res.activeMatchOrdinal || 0) : 0;
  $('#findCount').textContent = `${current} / ${total}`;
});

/* ===== Folders ===== */
function folderCandidates(theme, folderId = '') {
  const assigned = folderedItems(theme, folderId);
  const apps = tilesForTheme(theme, true).map(entry => ({ ref: `app:${entry.key}`, label: entry.item[0], detail: 'Приложение' }));
  const saved = readBookmarks().map(item => ({ ref: `bookmark:${item.url}`, label: item.title || item.url, detail: item.url }));
  return [...apps, ...saved].filter(item => !assigned.has(item.ref));
}

function editFolder(folderId = '') {
  if (!supportsFolders()) return;
  const theme = state.prefs.theme;
  const folder = foldersFor(theme).find(item => item.id === folderId);
  const selected = new Set(folder?.items || []);
  editingFolderId = folder?.id || '';
  $('#folderName').value = folder?.name || '';
  const candidates = folderCandidates(theme, editingFolderId);
  $('#folderChoices').innerHTML = `<h3>Приложения</h3>${candidates.filter(item => item.ref.startsWith('app:')).map(item => `<label class="folder-choice"><input type="checkbox" data-folder-choice="${esc(item.ref)}" ${selected.has(item.ref) ? 'checked' : ''}><span>${esc(item.label)}<small>${esc(item.detail)}</small></span></label>`).join('') || '<p class="folder-empty">Нет приложений</p>'}<h3>Закладки</h3>${candidates.filter(item => item.ref.startsWith('bookmark:')).map(item => `<label class="folder-choice"><input type="checkbox" data-folder-choice="${esc(item.ref)}" ${selected.has(item.ref) ? 'checked' : ''}><span>${esc(item.label)}<small>${esc(item.detail)}</small></span></label>`).join('') || '<p class="folder-empty">Нет закладок</p>'}`;
  $('#folderEditTitle').textContent = folder ? 'Настроить папку' : 'Новая папка';
  openDialog($('#folderEditDialog'));
}

function openFolder(folderId) {
  const folder = foldersFor().find(item => item.id === folderId);
  if (!folder) return;
  viewingFolderId = folder.id;
  $('#folderViewTitle').textContent = folder.name;
  const items = (folder.items || []).map(ref => resolveFolderItem(state.prefs.theme, ref)).filter(item => item && (item.url || item.action));
  $('#folderContents').innerHTML = items.map(item => `<button class="folder-content-item" ${item.action ? `data-folder-action="${esc(item.action)}"` : `data-folder-open="${esc(item.url)}"`}><span class="folder-content-glyph">${esc(item.glyph || '•')}</span><span>${esc(item.label)}</span></button>`).join('') || '<p class="folder-empty">Папка пуста. Добавьте в неё приложения или закладки.</p>';
  openDialog($('#folderViewDialog'));
}

function saveFolder() {
  const name = $('#folderName').value.trim().slice(0, 32);
  if (!name) { toast('Введите название папки'); return; }
  const theme = state.prefs.theme;
  const items = [...$('#folderChoices').querySelectorAll('[data-folder-choice]:checked')].map(input => input.dataset.folderChoice);
  const folders = { ...(state.prefs.folders || {}) };
  const list = [...foldersFor(theme)];
  const existing = list.findIndex(item => item.id === editingFolderId);
  const folder = { id: editingFolderId || crypto.randomUUID(), name, items };
  if (existing >= 0) list[existing] = folder;
  else list.push(folder);
  folders[theme] = list;
  persistPrefs({ folders });
  closeDialog($('#folderEditDialog'));
  renderHome();
  toast(editingFolderId ? 'Папка обновлена' : 'Папка создана');
  editingFolderId = '';
}

function deleteFolder(folderId) {
  const theme = state.prefs.theme;
  const folders = { ...(state.prefs.folders || {}) };
  folders[theme] = foldersFor(theme).filter(item => item.id !== folderId);
  persistPrefs({ folders });
  renderHome();
}

/* ===== Side/Full Panels (History, Bookmarks, Downloads) ===== */
function renderPanel() {
  const panel = $('#panel');
  if (panel.classList.contains('hidden')) return;
  if (panel.dataset.kind === 'history') {
    panel.innerHTML = `<div class="paneltop"><h2>${esc(tr('history'))}</h2><button class="textbutton" id="clearHistoryPanel">${esc(tr('clearHistoryPanel'))}</button><button class="icon" id="closePanel">×</button></div>${state.history.map(item => pageRow(item)).join('') || `<p class="panel-empty">${esc(tr('panelHistoryEmpty'))}</p>`}`;
  }
  if (panel.dataset.kind === 'bookmarks') {
    const list = readBookmarks();
    panel.innerHTML = `<div class="paneltop"><h2>${esc(tr('bookmarks'))}</h2><button class="textbutton" id="importPanel">${esc(tr('importBtn'))}</button><button class="textbutton" id="exportPanel">${esc(tr('exportBtn'))}</button><button class="icon" id="closePanel">×</button></div>${list.map(item => `<div class="pageRow" data-url="${esc(item.url)}" data-kind="bookmark"><span class="rowglyph">★</span><div class="rowtext"><div class="rowtitle">${esc(item.title || item.url)}</div><div class="rowurl">${esc(item.url)}</div></div><button class="icon small remove-bookmark" data-remove-bookmark="${esc(item.url)}" title="${esc(tr('removeBookmark'))}">×</button></div>`).join('') || `<p class="panel-empty">${esc(tr('panelBookmarksEmpty'))}</p>`}`;
  }
  if (panel.dataset.kind === 'downloads') {
    panel.innerHTML = `<div class="paneltop"><h2>${esc(tr('downloads'))}</h2><button class="icon" id="closePanel">×</button></div>${state.downloads.map(item => `<div class="panelrow"><span>↓</span><div class="rowtext"><div class="rowtitle">${esc(item.name)}</div><div class="rowurl">${esc(item.state)}${item.total ? ` · ${Math.min(100, Math.round((item.received / item.total) * 100))}%` : ''}</div></div><button class="textbutton" data-file="${esc(item.path)}">${esc(tr('showInFolder'))}</button></div>`).join('') || `<p class="panel-empty">${esc(tr('panelDownloadsEmpty'))}</p>`}`;
  }
}

function openPanel(kind) {
  closeThemeMenu(false);
  const panel = $('#panel');
  if (!panel.classList.contains('hidden') && panel.dataset.kind === kind) {
    closePanel();
    return;
  }
  panel.dataset.kind = kind;
  panel.classList.remove('hidden');
  renderPanel();
  syncOverlayState();
}

function closePanel(sync = true) {
  $('#panel').classList.add('hidden');
  if (sync) syncOverlayState();
}

/* ===== Tab Search, Tab Group, Custom URL Dialogs (Zero prompt() calls) ===== */
function renderTabSearchResults(query = '') {
  const q = query.trim().toLowerCase();
  const matches = state.tabs.filter(tab => !q || (tab.title || '').toLowerCase().includes(q) || (tab.url || '').toLowerCase().includes(q));
  $('#tabSearchResults').innerHTML = matches.map(tab => `
    <button type="button" class="tab-search-item ${tab.id === state.selectedId ? 'active' : ''}" data-pick-tab="${esc(tab.id)}">
      ${tab.favicon ? `<img class="tab-favicon" src="${esc(tab.favicon)}" alt="">` : '<span class="rowglyph">◇</span>'}
      <div class="rowtext">
        <div class="rowtitle">${esc(tab.title || 'Новая вкладка')}${tab.group ? ` · ${esc(tab.group)}` : ''}</div>
        <div class="rowurl">${esc(tab.url || 'Домашняя страница')}</div>
      </div>
      ${tab.id === state.selectedId ? '<span class="profile-current">Открыта</span>' : ''}
    </button>`).join('') || '<p class="folder-empty">Вкладки не найдены</p>';
}

function openTabSearch() {
  $('#tabSearchInput').value = '';
  renderTabSearchResults('');
  openDialog($('#tabSearchDialog'));
  $('#tabSearchInput').focus();
}

function openTabGroupDialog(tabId, currentGroup = '') {
  pendingGroupTabId = tabId || state.selectedId;
  $('#tabGroupInput').value = currentGroup || '';
  openDialog($('#tabGroupDialog'));
  $('#tabGroupInput').focus();
  $('#tabGroupInput').select();
}

function openCustomUrlDialog(key, currentUrl = '') {
  pendingCustomUrlKey = key;
  $('#customUrlInput').value = currentUrl || 'https://';
  openDialog($('#customUrlDialog'));
  $('#customUrlInput').focus();
  $('#customUrlInput').select();
}

/* ===== Main UI Sync ===== */
function update() {
  applyTheme();
  applyI18n();
  renderTabs();
  const ver = state.version || '0.8.5 SP1 Beta 2';
  $('#settingsBrand').textContent = tr('settingsBrand', { product: state.productName || 'TeOS Browser' });
  $('#settingsFooter').textContent = `${state.productName || 'TeOS Browser'} ${ver} · Chromium`;
  const tab = state.tabs.find(item => item.id === state.selectedId);
  const addr = $('#address');
  if (document.activeElement !== addr) addr.value = state.address || '';
  $('#privateBadge').hidden = !tab?.isPrivate;
  $('#security').textContent = (state.address || '').startsWith('https:') ? '🔒' : '◇';
  const zoomNote = state.zoom && state.zoom !== 100 ? ` · ${state.zoom}%` : '';
  $('#status').textContent = tab?.loading
    ? tr('loading')
    : (tab?.group ? `${tr('groupPrefix')}: ${tab.group}${zoomNote}` : `${state.profile?.guest ? tr('guestMode') : (state.profile?.name || tr('defaultStatus'))}${zoomNote}`);
  $('#profileButton').title = state.profile?.guest ? tr('guestMode') : `${tr('profilePrefix')}: ${state.profile?.name || tr('myProfile')}`;

  const reloadBtn = $('#reload');
  reloadBtn.textContent = tab?.loading ? '✕' : '↻';
  reloadBtn.title = tab?.loading ? tr('stopLoading') : tr('reload');

  const bookmarked = !!(tab?.url && readBookmarks().some(b => b.url === tab.url));
  $('#bookmark').textContent = bookmarked ? '★' : '☆';
  $('#bookmark').classList.toggle('bookmarked', bookmarked);
  $('#bookmark').title = bookmarked ? tr('removeBookmark') : tr('addBookmark');

  const home = isHomeUrl(state.address);
  $('#start').classList.toggle('hidden', !home);
  $('#back').disabled = !state.canGoBack;
  $('#forward').disabled = !state.canGoForward;
  renderHome();
  if (!$('#panel').classList.contains('hidden')) renderPanel();
  if (!$('#themeMenu').classList.contains('hidden')) renderThemeMenu();
  if ($('#settingsDialog').open) { renderTileControls(); renderWallpaperControls(); }
  syncOverlayState();
}

/* ===== Bookmarks ===== */
function bookmarkStore() { return state.profile?.guest ? sessionStorage : localStorage; }
function bookmarkKey() { return `lin-bookmarks-${state.profile?.id || 'default'}`; }
function readBookmarks() {
  try {
    const store = bookmarkStore();
    const legacy = state.profile?.id === 'default' ? store.getItem('lin-bookmarks') : null;
    return JSON.parse(store.getItem(bookmarkKey()) || legacy || '[]');
  } catch { return []; }
}
function bookmarks() { return readBookmarks(); }
function writeBookmarks(list) { bookmarkStore().setItem(bookmarkKey(), JSON.stringify(list)); }
function saveBookmark(item) {
  const list = bookmarks();
  if (list.some(page => page.url === item.url)) { toast('Страница уже сохранена'); return; }
  list.unshift(item);
  writeBookmarks(list);
  update();
  toast('Закладка сохранена');
  queueAccountSync();
}
function removeBookmark(url) {
  writeBookmarks(bookmarks().filter(page => page.url !== url));
  update();
  toast('Закладка удалена');
  queueAccountSync();
}

/* ===== Settings, Themes & Customization ===== */
function renderStyles() {
  $('#styles').innerHTML = styleData.map(item => `<button class="stylechoice ${state.prefs.theme === item.id ? 'active' : ''} ${item.id === 'material' && !materialUnlocked ? 'locked' : ''}" data-style="${item.id}"><b>${item.name}</b>${item.note}</button>`).join('');
}

function renderAbout() {
  const names = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' };
  const platform = names[state.platform] || state.platform || '—';
  $('#aboutRelease').textContent = state.releaseLabel || 'TeOS Browser 0.8.5 SP1';
  $('#aboutVersion').textContent = state.version || '0.8.5 SP1';
  $('#aboutPlatform').textContent = platform;
  $('#aboutCodename').textContent = state.buildCodename || '—';
}

function showSettingsPage(page) {
  const about = page === 'about';
  $('#settingsGeneral').hidden = about;
  $('#settingsAbout').hidden = !about;
  $('#settingsDialog [data-settings-page="general"]').classList.toggle('active', !about);
  $('#settingsDialog [data-settings-page="about"]').classList.toggle('active', about);
  if (about) renderAbout();
}

function requestMaterialUnlock(action) {
  materialDeclined = false;
  pendingMaterialAction = action || null;
  $('#themeUnlockError').textContent = '';
  $('#themeUnlockPassword').value = '';
  openDialog($('#themeUnlockDialog'));
  $('#themeUnlockPassword').focus();
}

function selectTheme(theme) {
  persistPrefs({ theme });
  renderStyles();
  shortcutTheme = theme;
  wallpaperTheme = theme;
  renderTileControls();
  renderWallpaperControls();
}

function closeMaterialUnlock() {
  materialDeclined = true;
  pendingMaterialAction = null;
  $('#themeUnlockPassword').value = '';
  closeDialog($('#themeUnlockDialog'));
}

function submitMaterialUnlock() {
  const password = $('#themeUnlockPassword').value;
  if (!password) { $('#themeUnlockError').textContent = 'Введите пароль темы.'; return; }
  $('#themeUnlockError').textContent = 'Проверяем пароль…';
  send('unlock-material', { password });
}

function renderWallpaperControls() {
  $('#wallpaperThemeTabs').innerHTML = THEME_TAB_LABELS
    .filter(([id]) => id !== 'material' || materialUnlocked)
    .map(([id, label]) => `<button class="shortcut-theme-tab ${wallpaperTheme === id ? 'active' : ''}" data-wallpaper-theme="${id}">${label}</button>`)
    .join('');
  const settings = state.prefs.themeBackgrounds?.[wallpaperTheme] || {};
  const defaults = {
    windows8: '#00183f',
    'windows8-reborn': '#eaf2fb',
    classic: '#3b6ea5',
    aero: '#1b6ca8',
    fluent: '#eef4fb',
    mavericks: '#1c5a75',
    yosemite: '#4b5b8c',
    macos9: '#666699',
    ios7: '#c5eff2',
    ios26: '#cbd7ee',
    blend: '#f2f0e9',
    material: '#f4effa'
  };
  $('#themeBgColor').value = validColor(settings.color, defaults[wallpaperTheme] || '#f2f0e9');
  $('#wallpaperImage').textContent = validImage(settings.image) ? tr('replaceImage') : tr('chooseImage');
}

function saveThemeBackground(theme, settings) {
  const themeBackgrounds = { ...(state.prefs.themeBackgrounds || {}) };
  if (!settings || (!settings.color && !settings.image)) delete themeBackgrounds[theme];
  else themeBackgrounds[theme] = settings;
  persistPrefs({ themeBackgrounds });
  renderWallpaperControls();
}

function categoryFor(label) {
  const map = {
    'store': 'store', 'xbox': 'xbox', 'game center': 'games', 'фото': 'photos', 'photos': 'photos',
    'календарь': 'calendar', 'calendar': 'calendar', 'музыка': 'music', 'itunes store': 'music', 'itunes': 'music',
    'карты': 'maps', 'maps': 'maps', 'интернет': 'internet', 'safari поиск': 'internet', 'поиск': 'internet',
    'сообщения': 'messages', 'люди': 'people', 'видео': 'video', 'quicktime': 'video', 'медиаплеер': 'video',
    'почта': 'mail', 'погода': 'weather', 'камера': 'camera', 'финансы': 'finance', 'проводник': 'file manager',
    'документы': 'file manager', 'macintosh hd': 'file manager', 'мой компьютер': 'file manager',
    'чтение': 'reader', 'заметки': 'notes', 'блокнот': 'notes', 'напоминания': 'reminders', 'акции': 'stocks',
    'киоск': 'news', 'новости': 'news', 'app store': 'appstore', 'passbook': 'wallet', 'компас': 'compass',
    'clock': 'clock', 'часы': 'clock', 'settings': 'settings', 'настройки': 'settings', 'панель управления': 'settings'
  };
  return map[label.toLowerCase()] || 'internet';
}

function shortcutDefault(theme, index, item) {
  if (item[3] === 'browser-settings') return 'browser-settings';
  if (DIRECT_URL_THEMES.includes(theme)) return item[3];
  return `https://duckduckgo.com/?q=${encodeURIComponent(item[3])}`;
}

function renderTileControls() {
  $('#shortcutThemeTabs').innerHTML = THEME_TAB_LABELS
    .filter(([id]) => id !== 'material' || materialUnlocked)
    .map(([id, label]) => `<button class="shortcut-theme-tab ${shortcutTheme === id ? 'active' : ''}" data-shortcut-theme="${id}">${label}</button>`)
    .join('');
  $('#customTileTheme option[value="material"]').disabled = !materialUnlocked;
  const entries = tilesForTheme(shortcutTheme, true);
  const hiddenTiles = state.prefs.hiddenTiles?.[shortcutTheme] || [];
  const sizable = ['windows8', 'windows8-reborn'].includes(shortcutTheme);
  const md3Customizable = shortcutTheme === 'material';
  $('#shortcutSettings').innerHTML = entries.map(({ item, key, custom, record, index }) => {
    const label = item[0];
    const defaultUrl = custom ? record.url : shortcutDefault(shortcutTheme, index, item);
    const value = state.prefs.tileTargets?.[key] || defaultUrl;
    const isLocked = defaultUrl === 'browser-settings';
    const hidden = hiddenTiles.includes(key);
    const choices = [[`Поиск: ${label}`, defaultUrl], ...(serviceChoices[categoryFor(label)] || [])];
    const selected = choices.findIndex(([, url]) => url === value);
    const isCustom = !isLocked && selected < 0;
    const paint = state.prefs.tileAppearance?.[key] || {};
    const paintColor = validColor(paint.color, item[2]);
    const hasBackground = !!validImage(paint.backgroundImage);
    const hasIcon = !!validImage(paint.iconImage);
    const iconSize = ['small', 'medium', 'large'].includes(paint.iconSize) ? paint.iconSize : 'medium';
    const iconShape = ['auto', 'circle', 'squircle', 'pill', 'leaf', 'cookie', 'arch'].includes(paint.iconShape) ? paint.iconShape : 'auto';
    const tileSize = tileSizeFor(shortcutTheme, key, item[4] === 2 ? 2 : 1);
    const sizeValue = `${tileSize.w}x${tileSize.h}`;
    return `<div class="shortcut-card ${hidden ? 'tile-hidden' : ''}"><div class="shortcut-row"><span class="shortcut-label">${esc(label)}</span><select data-shortcut="${key}" ${isLocked ? 'disabled' : ''}>${choices.map(([name, url], i) => `<option value="${esc(url)}" ${!isCustom && i === (selected < 0 ? 0 : selected) ? 'selected' : ''}>${esc(name)}</option>`).join('')}<option value="__custom__" ${isCustom ? 'selected' : ''}>${esc(tr('customAddressOpt'))}</option></select></div><div class="appearance-row">${sizable ? `<label class="size-control">${esc(tr('sizeLabel'))} <select data-tile-size="${key}"><option value="1x1" ${sizeValue === '1x1' ? 'selected' : ''}>1 × 1</option><option value="2x1" ${sizeValue === '2x1' ? 'selected' : ''}>2 × 1</option><option value="2x2" ${sizeValue === '2x2' ? 'selected' : ''}>2 × 2</option></select></label>` : ''}${md3Customizable ? `<label class="size-control">${esc(tr('iconSizeLabel'))} <select data-tile-icon-size="${key}"><option value="small" ${iconSize === 'small' ? 'selected' : ''}>${esc(tr('iconSmall'))}</option><option value="medium" ${iconSize === 'medium' ? 'selected' : ''}>${esc(tr('iconMedium'))}</option><option value="large" ${iconSize === 'large' ? 'selected' : ''}>${esc(tr('iconLarge'))}</option></select></label><label class="size-control">${esc(tr('iconShapeLabel'))} <select data-tile-icon-shape="${key}"><option value="auto" ${iconShape === 'auto' ? 'selected' : ''}>${esc(tr('shapeAuto'))}</option><option value="circle" ${iconShape === 'circle' ? 'selected' : ''}>${esc(tr('shapeCircle'))}</option><option value="squircle" ${iconShape === 'squircle' ? 'selected' : ''}>${esc(tr('shapeSquircle'))}</option><option value="pill" ${iconShape === 'pill' ? 'selected' : ''}>${esc(tr('shapePill'))}</option><option value="leaf" ${iconShape === 'leaf' ? 'selected' : ''}>${esc(tr('shapeLeaf'))}</option><option value="cookie" ${iconShape === 'cookie' ? 'selected' : ''}>${esc(tr('shapeCookie'))}</option><option value="arch" ${iconShape === 'arch' ? 'selected' : ''}>${esc(tr('shapeArch'))}</option></select></label>` : ''}<label class="color-control"><input type="color" value="${paintColor}" data-tile-color="${key}"><span>${esc(tr('colorLabel'))}</span></label><button class="appearance-button ${hasBackground ? 'chosen' : ''}" data-tile-background="${key}">${esc(tr('bgBtn'))}${hasBackground ? ' ✓' : ''}</button><button class="appearance-button ${hasIcon ? 'chosen' : ''}" data-app-icon="${key}">${esc(tr('iconBtn'))}${hasIcon ? ' ✓' : ''}</button>${custom ? `<button class="appearance-button delete-tile" data-delete-tile="${record.id}">${esc(tr('deleteBtn'))}</button>` : `<button class="appearance-button" data-${hidden ? 'restore' : 'hide'}-tile="${key}" data-theme="${shortcutTheme}">${esc(hidden ? tr('restoreBtn') : tr('hideBtn'))}</button>`}<button class="appearance-button reset-appearance" data-reset-appearance="${key}">${esc(tr('reset'))}</button></div></div>`;
  }).join('');
}

function saveTileTarget(key, url) {
  const tileTargets = { ...(state.prefs.tileTargets || {}), [key]: url };
  persistPrefs({ tileTargets });
  renderTileControls();
}

function saveTileAppearance(key, patch) {
  const tileAppearance = { ...(state.prefs.tileAppearance || {}), [key]: { ...(state.prefs.tileAppearance?.[key] || {}), ...patch } };
  persistPrefs({ tileAppearance });
  renderTileControls();
}

function openCreateTile() {
  $('#customTileTheme').value = state.prefs.theme;
  $('#customTileLabel').value = '';
  $('#customTileUrl').value = '';
  $('#customTileIcon').value = '✦';
  $('#customTileColor').value = state.prefs.theme === 'windows8' ? '#0078d7' : '#6750a4';
  openDialog($('#createTileDialog'));
  $('#customTileLabel').focus();
}

function saveCustomTile() {
  const label = $('#customTileLabel').value.trim();
  const raw = $('#customTileUrl').value.trim();
  let url;
  try { url = new URL(raw); } catch {}
  if (!label || !url || !['http:', 'https:'].includes(url.protocol)) {
    toast('Укажите название и корректный адрес сайта');
    return;
  }
  const theme = $('#customTileTheme').value;
  const tileId = crypto.randomUUID();
  const tile = { id: tileId, theme, label, icon: $('#customTileIcon').value.trim() || '✦', color: $('#customTileColor').value, url: url.href };
  const customTiles = [...(state.prefs.customTiles || []), tile];
  const tileOrder = { ...(state.prefs.tileOrder || {}), [theme]: [...(state.prefs.tileOrder?.[theme] || []), `custom-${tileId}`] };
  persistPrefs({ customTiles, tileOrder });
  closeDialog($('#createTileDialog'));
  toast('Плитка создана');
}

function showProfiles() {
  $('#profileList').innerHTML = (state.profiles || []).map(item => `<button class="profile-option ${item.id === state.profile?.id ? 'active' : ''}" data-profile-id="${esc(item.id)}"><span class="profile-avatar">${esc(item.name.slice(0, 1).toUpperCase())}</span><span>${esc(item.name)}</span>${item.id === state.profile?.id ? '<span class="profile-current">Текущий</span>' : ''}</button>`).join('');
  openDialog($('#profileDialog'));
}

function reorderTile(from, to, theme) {
  if (!from || !to || from === to) return;
  const keys = tilesForTheme(theme).map(item => item.key);
  const fromIndex = keys.indexOf(from);
  const toIndex = keys.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) return;
  keys.splice(toIndex, 0, keys.splice(fromIndex, 1)[0]);
  persistPrefs({ tileOrder: { ...(state.prefs.tileOrder || {}), [theme]: keys } });
}

function syncablePreferences() {
  const keys = ['lang', 'engine', 'theme', 'dark', 'home', 'restore', 'tileTargets', 'tileAppearance', 'themeBackgrounds', 'tileOrder', 'tileSizes', 'folders', 'hiddenTiles', 'customTiles', 'blockAds'];
  return Object.fromEntries(keys.filter(key => key in state.prefs).map(key => [key, state.prefs[key]]));
}

function queueAccountSync() {
  if (!state.account?.authenticated) return;
  clearTimeout(accountSyncTimer);
  accountSyncTimer = setTimeout(() => send('account-sync-put', { data: { preferences: syncablePreferences(), bookmarks: bookmarks() } }), 1200);
}

function openAccountDialog() {
  $('#accountServer').value = state.prefs.accountServer || '';
  $('#accountNickname').value = state.account?.nickname || '';
  $('#accountEmail').value = state.account?.email || '';
  updateAccountUI();
  openDialog($('#accountDialog'));
}

function updateAccountUI() {
  const signedIn = !!state.account?.authenticated;
  const local = !!state.account?.local;
  $('#openAccount').textContent = signedIn ? `Аккаунт: ${state.account.nickname}` : 'Войти в аккаунт TeOS Browser';
  $('#accountSync').hidden = !signedIn || local;
  $('#accountLogout').hidden = !signedIn;
  $('#accountRegister').disabled = signedIn;
  $('#accountLogin').disabled = signedIn;
  $('#accountStatus').textContent = signedIn
    ? (local ? `Локальный аккаунт: ${state.account.nickname}. Синхронизация станет доступна с сервером.` : `Вход выполнен: ${state.account.nickname}${state.account.email2fa ? ' · email-код включён' : ''}`)
    : 'Укажите сервер для сетевого аккаунта или оставьте поле пустым для локального входа.';
}

function beginAccountAction(action) {
  const server = $('#accountServer').value.trim();
  const nickname = $('#accountNickname').value.trim();
  const password = $('#accountPassword').value;
  const email = $('#accountEmail').value.trim();
  const email2fa = $('#accountEmail2fa').checked;
  if (!nickname || !password) { $('#accountStatus').textContent = 'Заполните ник и пароль.'; return; }
  if (!server) {
    if (email2fa) { $('#accountStatus').textContent = 'Email-код включится после подключения сервера. Снимите этот флажок для локального аккаунта.'; return; }
    $('#accountStatus').textContent = action === 'account-register' ? 'Создаём локальный аккаунт…' : 'Выполняем локальный вход…';
    send(action === 'account-register' ? 'account-local-register' : 'account-local-login', { nickname, password, email });
    return;
  }
  if (action === 'account-register' && [...password].length < 12) {
    $('#accountStatus').textContent = 'Для нового аккаунта задайте пароль длиной не менее 12 символов.';
    return;
  }
  persistPrefs({ accountServer: server });
  $('#accountStatus').textContent = 'Связываемся с сервером…';
  send(action, { server, nickname, password, email, email2fa });
}

function openSettings(page = 'general') {
  openDialog($('#settingsDialog'));
  showSettingsPage(page);
  renderStyles();
  shortcutTheme = state.prefs.theme;
  wallpaperTheme = state.prefs.theme;
  renderTileControls();
  renderWallpaperControls();
  renderAbout();
}

function persistPrefs(patch) {
  state.prefs = { ...state.prefs, ...patch };
  send('prefs', patch);
  update();
  queueAccountSync();
}

/* ===== IPC Listeners ===== */
window.lin.onState(next => {
  Object.assign(state, next);
  update();
  updateAccountUI();
  renderAbout();
  if (!$('#settingsDialog').open) {
    $('#language').value = state.prefs.lang || 'ru';
    $('#engine').value = state.prefs.engine;
    $('#homePage').value = state.prefs.home;
    $('#restore').checked = state.prefs.restore;
    $('#darkMode').checked = state.prefs.dark;
    $('#blockAds').checked = state.prefs.blockAds !== false;
  }
});

window.lin.onMaterialUnlockResult(result => {
  if (!result?.ok) {
    $('#themeUnlockError').textContent = result?.error || 'Не удалось открыть тему.';
    $('#themeUnlockPassword').value = '';
    $('#themeUnlockPassword').focus();
    return;
  }
  materialUnlocked = true;
  materialDeclined = false;
  const action = pendingMaterialAction;
  pendingMaterialAction = null;
  $('#themeUnlockPassword').value = '';
  closeDialog($('#themeUnlockDialog'));
  renderStyles();
  renderTileControls();
  renderWallpaperControls();
  if (action) action();
  else if (state.prefs.theme === 'material') selectTheme('material');
});

window.lin.onBookmarkRequest(item => saveBookmark(item));
window.lin.onBookmarkSave(item => saveBookmark(item));
window.lin.onPipResult(ok => toast(ok ? 'Видео открыто в отдельном окне' : 'На этой странице не найдено готовое к воспроизведению видео'));
window.lin.onPromptGroup(({ id, group }) => openTabGroupDialog(id, group));

window.lin.onAccountResult(result => {
  if (!result.ok) { $('#accountStatus').textContent = result.error; toast(result.error); return; }
  const data = result.data || {};
  if (['register', 'login'].includes(result.action) && data.challengeId) {
    accountChallenge = data.challengeId;
    $('#accountCodeSection').hidden = false;
    $('#accountStatus').textContent = data.message || 'Код отправлен на email.';
    return;
  }
  if (['local-register', 'local-login'].includes(result.action)) {
    accountChallenge = '';
    $('#accountCodeSection').hidden = true;
    $('#accountPassword').value = '';
    $('#accountEmail2fa').checked = false;
    updateAccountUI();
    $('#accountStatus').textContent = data.sessionStored === false
      ? 'Аккаунт создан, но защищённую сессию не удалось сохранить.'
      : 'Локальный аккаунт готов. Его запись находится в одном файле на этом устройстве; пароль хранится только в виде хеша.';
    return;
  }
  if (['register', 'login', 'verify'].includes(result.action)) {
    accountChallenge = '';
    $('#accountCodeSection').hidden = true;
    $('#accountPassword').value = '';
    $('#accountEmail2fa').checked = !!data.user?.email2fa;
    updateAccountUI();
    $('#accountStatus').textContent = data.sessionStored === false
      ? 'Вход выполнен, но системное хранилище ключей недоступно: сессия не сохранится после закрытия браузера.'
      : 'Вход выполнен. Получаем синхронизированные данные…';
    send('account-sync-get', {});
    return;
  }
  if (result.action === 'sync-get') $('#accountStatus').textContent = 'Получены синхронизированные данные.';
  if (result.action === 'sync-put') $('#accountStatus').textContent = 'Синхронизация завершена.';
  if (result.action === 'logout') {
    accountChallenge = '';
    $('#accountCodeSection').hidden = true;
    $('#accountStatus').textContent = 'Вы вышли из аккаунта.';
    updateAccountUI();
  }
});

window.lin.onAccountSyncData(data => {
  const remotePrefs = data?.preferences || {};
  if (Object.keys(remotePrefs).length) persistPrefs({ ...remotePrefs, accountServer: state.prefs.accountServer });
  const merged = [...(Array.isArray(data?.bookmarks) ? data.bookmarks : []), ...bookmarks()].filter((item, index, list) => item?.url && list.findIndex(other => other.url === item.url) === index);
  writeBookmarks(merged);
  renderHome();
  queueAccountSync();
});

/* ===== Dialog Lifecycle Sync ===== */
$$('dialog').forEach(dialog => {
  dialog.addEventListener('close', () => syncOverlayState());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog(dialog);
  });
});

/* ===== Toolbar & Navigation Events ===== */
$('#newTab').onclick = () => send('new-tab');
$('#back').onclick = () => send('back');
$('#forward').onclick = () => send('forward');
$('#reload').onclick = () => {
  const tab = state.tabs.find(item => item.id === state.selectedId);
  send(tab?.loading ? 'stop' : 'reload');
};
$('#home').onclick = () => { closePanel(); closeThemeMenu(); send('home'); };
$('#address').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    closePanel();
    closeThemeMenu();
    send('navigate', $('#address').value);
    $('#address').blur();
  }
});
$('#address').addEventListener('focus', () => $('#address').select());

$('#bookmark').onclick = () => {
  const tab = state.tabs.find(item => item.id === state.selectedId);
  if (!tab?.url) { toast('Откройте сайт, чтобы добавить его в закладки'); return; }
  if (readBookmarks().some(b => b.url === tab.url)) removeBookmark(tab.url);
  else saveBookmark({ title: tab.title, url: tab.url });
};

$('#historyButton').onclick = () => openPanel('history');
$('#bookmarksButton').onclick = () => openPanel('bookmarks');
$('#downloadsButton').onclick = () => openPanel('downloads');
$('#settingsButton').onclick = () => openSettings('general');
$('#pipButton').onclick = () => send('picture-in-picture');
$('#profileButton').onclick = showProfiles;
$('#menuButton').onclick = toggleThemeMenu;
$('#tabSearch').onclick = openTabSearch;
$('#menuBackdrop').onclick = () => closeThemeMenu();

/* ===== Theme Menu Actions ===== */
$('#themeMenu').addEventListener('click', event => {
  const btn = event.target.closest('[data-menu-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.menuAction;
  if (action === 'zoom-in' || action === 'zoom-out' || action === 'zoom-reset') {
    send(action);
    return;
  }
  closeThemeMenu();
  switch (action) {
    case 'new-tab': send('new-tab'); break;
    case 'new-private': send('new-private'); break;
    case 'reopen-tab': send('reopen-tab'); break;
    case 'tab-search': openTabSearch(); break;
    case 'find': openFindBar(); break;
    case 'bookmarks': openPanel('bookmarks'); break;
    case 'history': openPanel('history'); break;
    case 'downloads': openPanel('downloads'); break;
    case 'pip': send('picture-in-picture'); break;
    case 'profiles': showProfiles(); break;
    case 'settings': openSettings('general'); break;
    case 'about': openSettings('about'); break;
  }
});

/* ===== Find Bar Events ===== */
$('#findInput').addEventListener('input', () => {
  const text = $('#findInput').value;
  if (!text) { send('stop-find'); $('#findCount').textContent = '0 / 0'; return; }
  send('find-in-page', { text, forward: true, findNext: false });
});
$('#findInput').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    send('find-in-page', { text: $('#findInput').value, forward: !event.shiftKey, findNext: true });
  } else if (event.key === 'Escape') {
    closeFindBar();
  }
});
$('#findNext').onclick = () => send('find-in-page', { text: $('#findInput').value, forward: true, findNext: true });
$('#findPrev').onclick = () => send('find-in-page', { text: $('#findInput').value, forward: false, findNext: true });
$('#findClose').onclick = closeFindBar;

/* ===== Tab Strip Events ===== */
$('#tabs').addEventListener('click', event => {
  const close = event.target.closest('[data-close]');
  if (close) { event.stopPropagation(); send('close-tab', { id: close.dataset.close }); return; }
  const tab = event.target.closest('[data-id]');
  if (tab) { closePanel(); closeThemeMenu(); send('select-tab', { id: tab.dataset.id }); }
});
$('#tabs').addEventListener('auxclick', event => {
  if (event.button !== 1) return;
  const tab = event.target.closest('[data-id]');
  if (tab) { event.preventDefault(); send('close-tab', { id: tab.dataset.id }); }
});
$('#tabs').addEventListener('dblclick', event => {
  if (!event.target.closest('[data-id]')) send('new-tab');
});
$('#tabs').addEventListener('contextmenu', event => {
  const button = event.target.closest('[data-id]');
  if (!button) return;
  event.preventDefault();
  send('tab-context-menu', { id: button.dataset.id });
});

/* ===== Dialog Buttons ===== */
$('#closeProfiles').onclick = () => closeDialog($('#profileDialog'));
$('#createProfile').onclick = () => {
  const name = $('#profileName').value.trim();
  if (!name) { toast('Введите имя профиля'); return; }
  $('#profileName').value = '';
  closeDialog($('#profileDialog'));
  send('create-profile', { name });
};
$('#guestProfile').onclick = () => { closeDialog($('#profileDialog')); send('guest-profile'); };
$('#profileList').addEventListener('click', event => {
  const button = event.target.closest('[data-profile-id]');
  if (button) { closeDialog($('#profileDialog')); send('switch-profile', { id: button.dataset.profileId }); }
});

$('#closeCreateTile').onclick = () => closeDialog($('#createTileDialog'));
$('#saveCustomTile').onclick = saveCustomTile;
$('#customTileUrl').addEventListener('keydown', event => { if (event.key === 'Enter') saveCustomTile(); });

$('#openAccount').onclick = () => { closeDialog($('#profileDialog')); openAccountDialog(); };
$('#closeAccount').onclick = () => closeDialog($('#accountDialog'));
$('#accountRegister').onclick = () => beginAccountAction('account-register');
$('#accountLogin').onclick = () => beginAccountAction('account-login');
$('#accountVerify').onclick = () => {
  const code = $('#accountCode').value.trim();
  if (!accountChallenge || !/^\d{6}$/.test(code)) { toast('Введите код из письма'); return; }
  send('account-verify', { server: $('#accountServer').value.trim(), challengeId: accountChallenge, code });
};
$('#accountSync').onclick = () => { send('account-sync-get', {}); $('#accountStatus').textContent = 'Получаем данные аккаунта…'; };
$('#accountLogout').onclick = () => send('account-logout', {});

$('#closeSettings').onclick = () => closeDialog($('#settingsDialog'));
$('#settingsDialog .settings-tabs').addEventListener('click', event => {
  const button = event.target.closest('[data-settings-page]');
  if (button) showSettingsPage(button.dataset.settingsPage);
});

$('#closeThemeUnlock').onclick = closeMaterialUnlock;
$('#cancelThemeUnlock').onclick = closeMaterialUnlock;
$('#submitThemeUnlock').onclick = submitMaterialUnlock;
$('#themeUnlockPassword').addEventListener('keydown', event => { if (event.key === 'Enter') submitMaterialUnlock(); });
$('#themeUnlockDialog').addEventListener('cancel', () => { materialDeclined = true; pendingMaterialAction = null; });

$('#closeTabSearch').onclick = () => closeDialog($('#tabSearchDialog'));
$('#tabSearchInput').addEventListener('input', () => renderTabSearchResults($('#tabSearchInput').value));
$('#tabSearchInput').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    const first = $('#tabSearchResults [data-pick-tab]');
    if (first) { closeDialog($('#tabSearchDialog')); send('select-tab', { id: first.dataset.pickTab }); }
  }
});
$('#tabSearchResults').addEventListener('click', event => {
  const btn = event.target.closest('[data-pick-tab]');
  if (btn) { closeDialog($('#tabSearchDialog')); send('select-tab', { id: btn.dataset.pickTab }); }
});

$('#closeTabGroup').onclick = () => closeDialog($('#tabGroupDialog'));
$('#cancelTabGroup').onclick = () => closeDialog($('#tabGroupDialog'));
$('#saveTabGroup').onclick = () => {
  send('set-group', { id: pendingGroupTabId, value: $('#tabGroupInput').value.trim() });
  closeDialog($('#tabGroupDialog'));
  toast('Группа вкладки обновлена');
};
$('#tabGroupInput').addEventListener('keydown', event => { if (event.key === 'Enter') $('#saveTabGroup').click(); });
$('#tabGroupDialog').addEventListener('click', event => {
  const presetKey = event.target.closest('[data-group-preset-key]');
  if (presetKey) { $('#tabGroupInput').value = tr(presetKey.dataset.groupPresetKey); return; }
  const preset = event.target.closest('[data-group-preset]');
  if (preset) $('#tabGroupInput').value = preset.dataset.groupPreset;
});

$('#closeCustomUrl').onclick = () => { closeDialog($('#customUrlDialog')); renderTileControls(); };
$('#cancelCustomUrl').onclick = () => { closeDialog($('#customUrlDialog')); renderTileControls(); };
$('#saveCustomUrl').onclick = () => {
  let url;
  try { url = new URL($('#customUrlInput').value.trim()); } catch {}
  if (!url || !['http:', 'https:'].includes(url.protocol)) { toast('Укажите корректный адрес сайта (https://…)'); return; }
  saveTileTarget(pendingCustomUrlKey, url.href);
  closeDialog($('#customUrlDialog'));
  toast('Адрес плитки сохранён');
};
$('#customUrlInput').addEventListener('keydown', event => { if (event.key === 'Enter') $('#saveCustomUrl').click(); });

/* ===== Panel & Home Events ===== */
$('#panel').addEventListener('click', event => {
  if (event.target.closest('#closePanel')) { closePanel(); return; }
  if (event.target.closest('#clearHistoryPanel')) { send('clear-history'); toast('История очищена'); return; }
  if (event.target.closest('#exportPanel')) { exportBookmarks(); return; }
  if (event.target.closest('#importPanel')) { $('#bookmarkFile').click(); return; }
  const removeBtn = event.target.closest('[data-remove-bookmark]');
  if (removeBtn) { event.stopPropagation(); removeBookmark(removeBtn.dataset.removeBookmark); return; }
  const file = event.target.closest('[data-file]');
  if (file) { send('open-file', { path: file.dataset.file }); return; }
  const row = event.target.closest('[data-url]');
  if (row) { closePanel(); send('navigate', row.dataset.url); }
});

$('#start').addEventListener('click', event => {
  const folder = event.target.closest('[data-folder-id]');
  if (folder) { openFolder(folder.dataset.folderId); return; }
  const tile = event.target.closest('[data-tile]');
  if (tile) {
    if (tile.dataset.action === 'create-tile') { openCreateTile(); return; }
    if (tile.dataset.action === 'browser-settings') { openSettings(); return; }
    if (tile.dataset.tile) send('navigate', tile.dataset.tile);
    else $('#address').focus();
    return;
  }
  const row = event.target.closest('[data-url]');
  if (row) send('navigate', row.dataset.url);
});

$('#createFolderButton').onclick = () => editFolder();
$('#closeFolderView').onclick = () => closeDialog($('#folderViewDialog'));
$('#closeFolderEdit').onclick = () => closeDialog($('#folderEditDialog'));
$('#saveFolder').onclick = saveFolder;
$('#editFolderButton').onclick = () => { const folderId = viewingFolderId; closeDialog($('#folderViewDialog')); editFolder(folderId); };
$('#deleteFolderButton').onclick = () => { deleteFolder(viewingFolderId); closeDialog($('#folderViewDialog')); toast('Папка удалена'); };
$('#folderContents').addEventListener('click', event => {
  const item = event.target.closest('[data-folder-open],[data-folder-action]');
  if (!item) return;
  closeDialog($('#folderViewDialog'));
  if (item.dataset.folderAction === 'browser-settings') openSettings();
  else if (item.dataset.folderOpen) send('navigate', item.dataset.folderOpen);
});

$('#tiles').addEventListener('dragstart', event => {
  const tile = event.target.closest('[data-tile-key]');
  if (!tile) return;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', tile.dataset.tileKey);
  tile.classList.add('dragging');
});
$('#tiles').addEventListener('dragend', event => event.target.closest('[data-tile-key]')?.classList.remove('dragging'));
$('#tiles').addEventListener('dragover', event => { if (event.target.closest('[data-tile-key]')) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } });
$('#tiles').addEventListener('drop', event => {
  const target = event.target.closest('[data-tile-key]');
  const create = event.target.closest('.create-tile');
  if (!target && !create) return;
  event.preventDefault();
  const from = event.dataTransfer.getData('text/plain');
  const to = target?.dataset.tileKey || tilesForTheme(state.prefs.theme).at(-1)?.key;
  reorderTile(from, to, state.prefs.theme);
});

$('#styles').addEventListener('click', event => {
  const choice = event.target.closest('[data-style]');
  if (!choice) return;
  selectTheme(choice.dataset.style);
});
$('#shortcutThemeTabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-shortcut-theme]');
  if (tab) { shortcutTheme = tab.dataset.shortcutTheme; renderTileControls(); }
});
$('#wallpaperThemeTabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-wallpaper-theme]');
  if (tab) { wallpaperTheme = tab.dataset.wallpaperTheme; renderWallpaperControls(); }
});
$('#themeBgColor').addEventListener('change', event => {
  const current = state.prefs.themeBackgrounds?.[wallpaperTheme] || {};
  saveThemeBackground(wallpaperTheme, { ...current, color: event.target.value, image: '' });
});
$('#wallpaperImage').addEventListener('click', () => { pendingAppearanceUpload = { key: wallpaperTheme, kind: 'themeBackgroundImage' }; $('#appearanceFile').click(); });
$('#resetWallpaper').addEventListener('click', () => saveThemeBackground(wallpaperTheme, null));

$('#shortcutSettings').addEventListener('change', event => {
  const size = event.target.closest('[data-tile-size]');
  if (size) {
    const [w, h] = size.value.split('x').map(Number);
    const tileSizes = { ...(state.prefs.tileSizes || {}) };
    const themeSizes = { ...(tileSizes[shortcutTheme] || {}) };
    themeSizes[size.dataset.tileSize] = { w, h };
    tileSizes[shortcutTheme] = themeSizes;
    persistPrefs({ tileSizes });
    renderTileControls();
    return;
  }
  const color = event.target.closest('[data-tile-color]');
  if (color) { saveTileAppearance(color.dataset.tileColor, { color: color.value }); return; }
  const iconSize = event.target.closest('[data-tile-icon-size]');
  if (iconSize) { saveTileAppearance(iconSize.dataset.tileIconSize, { iconSize: iconSize.value }); return; }
  const iconShape = event.target.closest('[data-tile-icon-shape]');
  if (iconShape) { saveTileAppearance(iconShape.dataset.tileIconShape, { iconShape: iconShape.value }); return; }
  const select = event.target.closest('[data-shortcut]');
  if (!select) return;
  const key = select.dataset.shortcut;
  if (select.value === '__custom__') {
    openCustomUrlDialog(key, state.prefs.tileTargets?.[key] || '');
    return;
  }
  saveTileTarget(key, select.value);
});

$('#shortcutSettings').addEventListener('click', event => {
  const background = event.target.closest('[data-tile-background]');
  const icon = event.target.closest('[data-app-icon]');
  const reset = event.target.closest('[data-reset-appearance]');
  const del = event.target.closest('[data-delete-tile]');
  const hide = event.target.closest('[data-hide-tile]');
  const restore = event.target.closest('[data-restore-tile]');
  if (hide || restore) {
    const button = hide || restore;
    const theme = button.dataset.theme;
    const key = button.dataset[hide ? 'hideTile' : 'restoreTile'];
    const hiddenTiles = { ...(state.prefs.hiddenTiles || {}) };
    const set = new Set(hiddenTiles[theme] || []);
    if (hide) set.add(key); else set.delete(key);
    hiddenTiles[theme] = [...set];
    persistPrefs({ hiddenTiles });
    renderTileControls();
    return;
  }
  if (del) {
    const tileId = del.dataset.deleteTile;
    const customTiles = (state.prefs.customTiles || []).filter(tile => tile.id !== tileId);
    const tileAppearance = { ...(state.prefs.tileAppearance || {}) };
    const tileTargets = { ...(state.prefs.tileTargets || {}) };
    delete tileAppearance[`custom-${tileId}`];
    delete tileTargets[`custom-${tileId}`];
    persistPrefs({ customTiles, tileAppearance, tileTargets });
    renderTileControls();
    return;
  }
  if (background || icon) {
    pendingAppearanceUpload = { key: (background || icon).dataset.tileBackground || (background || icon).dataset.appIcon, kind: background ? 'backgroundImage' : 'iconImage' };
    $('#appearanceFile').click();
    return;
  }
  if (reset) {
    const tileAppearance = { ...(state.prefs.tileAppearance || {}) };
    delete tileAppearance[reset.dataset.resetAppearance];
    persistPrefs({ tileAppearance });
    renderTileControls();
  }
});

$('#appearanceFile').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  const pending = pendingAppearanceUpload;
  event.target.value = '';
  pendingAppearanceUpload = null;
  if (!file || !pending) return;
  if (file.size > 12 * 1024 * 1024) { toast('Выберите изображение размером до 12 МБ'); return; }
  try {
    const image = await createImageBitmap(file);
    const limit = pending.kind === 'iconImage' ? 512 : pending.kind === 'themeBackgroundImage' ? 1920 : 1200;
    const scale = Math.min(1, limit / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const data = canvas.toDataURL('image/webp', 0.86);
    if (pending.kind === 'themeBackgroundImage') {
      const current = state.prefs.themeBackgrounds?.[pending.key] || {};
      saveThemeBackground(pending.key, { ...current, image: data });
      toast('Обои обновлены');
    } else {
      saveTileAppearance(pending.key, { [pending.kind]: data });
      toast(pending.kind === 'iconImage' ? 'Иконка обновлена' : 'Фон плитки обновлён');
    }
  } catch { toast('Не удалось обработать это изображение'); }
});

$('#language').onchange = event => persistPrefs({ lang: event.target.value });
$('#darkMode').onchange = event => persistPrefs({ dark: event.target.checked });
$('#engine').onchange = event => persistPrefs({ engine: event.target.value });
$('#homePage').onchange = event => persistPrefs({ home: event.target.value.trim() || 'teos://home' });
$('#restore').onchange = event => persistPrefs({ restore: event.target.checked });
$('#blockAds').onchange = event => persistPrefs({ blockAds: event.target.checked });
$('#clearHistory').onclick = () => { send('clear-history'); toast('История очищена'); };
$('#clearData').onclick = () => { send('clear-history'); toast('История очищена'); };

function exportBookmarks() {
  const blob = new Blob([JSON.stringify(bookmarks(), null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'TeOS-Browser-bookmarks.json';
  link.click();
  URL.revokeObjectURL(link.href);
}
$('#exportBookmarks').onclick = exportBookmarks;
$('#importBookmarks').onclick = () => $('#bookmarkFile').click();

const bookmarkFileInput = document.createElement('input');
bookmarkFileInput.type = 'file';
bookmarkFileInput.accept = '.json,application/json';
bookmarkFileInput.id = 'bookmarkFile';
bookmarkFileInput.hidden = true;
document.body.append(bookmarkFileInput);
bookmarkFileInput.onchange = async () => {
  try {
    const pages = JSON.parse(await bookmarkFileInput.files[0].text());
    if (!Array.isArray(pages)) throw new Error('bad');
    const merged = [...bookmarks(), ...pages.filter(p => p && /^https?:/.test(p.url) && !bookmarks().some(b => b.url === p.url))];
    writeBookmarks(merged);
    renderHome();
    toast('Закладки импортированы');
    queueAccountSync();
  } catch { toast('Не удалось прочитать этот JSON-файл'); }
  bookmarkFileInput.value = '';
};

$('#today').textContent = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

/* Reactive specular highlight tracking for iOS 26 Liquid Glass tiles */
document.addEventListener('pointermove', event => {
  if (state.prefs.theme !== 'ios26') return;
  const tile = event.target.closest('.tile, .homecolumns > section, .hero');
  if (!tile) return;
  const rect = tile.getBoundingClientRect();
  tile.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`);
  tile.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`);
}, { passive: true });

/* ===== Standard Desktop Browser Keyboard Shortcuts ===== */
document.addEventListener('keydown', event => {
  const mod = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();

  if (event.key === 'Escape') {
    if (!$('#themeMenu').classList.contains('hidden')) { closeThemeMenu(); return; }
    if (!$('#panel').classList.contains('hidden')) { closePanel(); return; }
    if (findBarOpen) { closeFindBar(); return; }
  }
  if (event.key === 'F5') { event.preventDefault(); send('reload'); return; }
  if (event.altKey && event.key === 'ArrowLeft') { event.preventDefault(); send('back'); return; }
  if (event.altKey && event.key === 'ArrowRight') { event.preventDefault(); send('forward'); return; }

  if (!mod) return;
  if (key === 't' && event.shiftKey) { event.preventDefault(); send('reopen-tab'); return; }
  if (key === 't') { event.preventDefault(); send('new-tab'); return; }
  if (key === 'n' && event.shiftKey) { event.preventDefault(); send('new-private'); return; }
  if (key === 'w') { event.preventDefault(); send('close-tab', { id: state.selectedId }); return; }
  if (key === 'l') { event.preventDefault(); $('#address').focus(); $('#address').select(); return; }
  if (key === 'r') { event.preventDefault(); send('reload'); return; }
  if (key === 'f') { event.preventDefault(); openFindBar(); return; }
  if (key === 'h') { event.preventDefault(); openPanel('history'); return; }
  if (key === 'j') { event.preventDefault(); openPanel('downloads'); return; }
  if (key === 'b') { event.preventDefault(); openPanel('bookmarks'); return; }
  if (key === 'd') { event.preventDefault(); $('#bookmark').click(); return; }
  if (key === ',') { event.preventDefault(); openSettings('general'); return; }
  if (key === '[' && event.metaKey) { event.preventDefault(); send('back'); return; }
  if (key === ']' && event.metaKey) { event.preventDefault(); send('forward'); return; }
  if (event.key === '=' || event.key === '+') { event.preventDefault(); send('zoom-in'); return; }
  if (event.key === '-') { event.preventDefault(); send('zoom-out'); return; }
  if (event.key === '0') { event.preventDefault(); send('zoom-reset'); return; }
  if (event.key === 'Tab' && state.tabs.length > 1) {
    event.preventDefault();
    const idx = state.tabs.findIndex(t => t.id === state.selectedId);
    const nextIdx = (idx + (event.shiftKey ? -1 : 1) + state.tabs.length) % state.tabs.length;
    send('select-tab', { id: state.tabs[nextIdx].id });
    return;
  }
  if (/^[1-9]$/.test(key) && state.tabs.length) {
    event.preventDefault();
    const target = key === '9' ? state.tabs.at(-1) : state.tabs[Number(key) - 1];
    if (target) send('select-tab', { id: target.id });
  }
});

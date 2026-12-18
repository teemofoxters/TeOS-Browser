const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const state = {
  tabs: [],
  selectedId: '',
  address: '',
  history: [],
  downloads: [],
  account: { authenticated: false },
  version: '1.0 X Remake',
  releaseLabel: 'TeOS Browser 1.0 X Remake',
  buildCodename: '',
  platform: '',
  zoom: 100,
  canReopen: false,
  prefs: {
    lang: 'ru',
    engine: 'DuckDuckGo',
    theme: 'blend',
    dark: false,
    legacyMode: false,
    seenWhatsNewX: false,
    classicBanner: 'Windows 2000 Pro',
    md3Palette: 'violet',
    ios26IconMode: 'default',
    ios26IconTint: '#38bdf8',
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

const ALL_THEMES = ['windows8', 'windows8-reborn', 'classic', 'aero', 'fluent', 'mavericks', 'yosemite', 'macos9', 'serenity', 'ios7', 'ios26', 'blend', 'material'];
const THEME_TAB_LABELS = [
  ['windows8', '8 Classic'],
  ['windows8-reborn', '8 Reborn'],
  ['classic', 'Classic'],
  ['aero', 'Windows Aero'],
  ['fluent', 'Windows Fluent'],
  ['mavericks', 'OS X Mavericks'],
  ['yosemite', 'OS X Yosemite'],
  ['macos9', 'Mac OS 9'],
  ['serenity', 'SerenityOS'],
  ['ios7', 'iOS 7'],
  ['ios26', 'iOS 26'],
  ['blend', 'Light Design'],
  ['material', 'Material Design 3']
];

const styleData = [
  { id: 'windows8', name: '8 Classic', note: 'Классический Metro · тёмный экран «Пуск» и Charms Bar' },
  { id: 'windows8-reborn', name: '8 Reborn', note: 'Новая плиточная тема · боковой центр действий' },
  { id: 'classic', name: 'Classic · Windows', note: 'Ретро-окна · выезжающее меню и настройки' },
  { id: 'aero', name: 'Windows Aero', note: 'Стеклянные панели Vista/7 · мягкое сияние и стекло' },
  { id: 'fluent', name: 'Windows Fluent', note: 'Mica и Acrylic · чистый стиль Windows 11' },
  { id: 'mavericks', name: 'OS X Mavericks', note: 'Металлик и Aqua · классика OS X 10.9 и Dock' },
  { id: 'yosemite', name: 'OS X Yosemite', note: 'Матовая полупрозрачность · плоский OS X 10.10' },
  { id: 'macos9', name: 'Mac OS 9', note: 'Классический Platinum · полосатые заголовки' },
  { id: 'serenity', name: 'SerenityOS', note: 'Ретро-Unix 90-х · терракотовые заголовки и чёткие фаски' },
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
const serenityTiles = [
  ['Browser', '🌐', '#3b7ea1', 'https://duckduckgo.com'],
  ['Help', '📕', '#b0482a', 'https://serenityos.org'],
  ['Home', '📁', '#c78c3a', 'https://drive.google.com'],
  ['Text Editor', '📝', '#d4b44a', 'https://keep.google.com'],
  ['System Monitor', '📊', '#2b8a8a', 'https://github.com'],
  ['Settings', '⚙', '#786c64', 'browser-settings']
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

const DIRECT_URL_THEMES = ['blend', 'material', 'classic', 'aero', 'fluent', 'mavericks', 'yosemite', 'macos9', 'serenity'];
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
function isLegacy() { return !!state.prefs.legacyMode; }
function brandName() { return isLegacy() ? 'linOS Browser' : (state.productName || 'TeOS Browser'); }
function brandShort() { return isLegacy() ? 'linOS' : 'TeOS'; }
function brandVersion() { return isLegacy() ? '1.0-Release' : (state.version || '1.0 X Remake'); }
function brandSlogan() { return isLegacy() ? 'One System. Every Era' : tr('welcomeSubtitle'); }
function visibleThemeTabs() {
  return THEME_TAB_LABELS
    .filter(([id]) => !isLegacy() || id !== 'windows8-reborn')
    .map(([id, label]) => {
      if (!isLegacy()) return [id, label];
      if (id === 'windows8') return [id, 'Metro'];
      if (id === 'blend') return [id, 'Mix Design'];
      return [id, label];
    });
}
const LEGACY_CARD_BEFORE = {
  name: 'TeOS Legacy',
  note: 'Невероятная тема · That\'s really an Evolution'
};
const LEGACY_CARD_AFTER = {
  name: 'linOS Classic',
  note: 'Почувствуйте, если бы TeOS никогда не вышла в свет'
};

const originalTextMap = new WeakMap();
const originalAttrMap = new WeakMap();

function applyGlobalTeosReplacement(active) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest('[data-no-legacy-replace="true"]') || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') continue;
    const val = node.nodeValue || '';
    if (active) {
      if (val.includes('TeOS')) {
        if (!originalTextMap.has(node)) originalTextMap.set(node, val);
        node.nodeValue = val.replaceAll('TeOS', 'linOS');
      }
    } else if (originalTextMap.has(node)) {
      const orig = originalTextMap.get(node);
      if (node.nodeValue === orig.replaceAll('TeOS', 'linOS')) node.nodeValue = orig;
      originalTextMap.delete(node);
    }
  }
  $$('[title],[placeholder]').forEach(el => {
    if (el.closest('[data-no-legacy-replace="true"]')) return;
    for (const attr of ['title', 'placeholder']) {
      const val = el.getAttribute(attr);
      if (!val) continue;
      let saved = originalAttrMap.get(el);
      if (active) {
        if (val.includes('TeOS')) {
          if (!saved) { saved = {}; originalAttrMap.set(el, saved); }
          if (!(attr in saved)) saved[attr] = val;
          el.setAttribute(attr, val.replaceAll('TeOS', 'linOS'));
        }
      } else if (saved && attr in saved) {
        if (val === saved[attr].replaceAll('TeOS', 'linOS')) el.setAttribute(attr, saved[attr]);
        delete saved[attr];
      }
    }
  });
}

function applyLegacyBranding() {
  const legacy = isLegacy();
  document.body.classList.toggle('legacy-era', legacy);
  document.title = brandName();
  const mark = $('.linmark');
  if (mark) mark.innerHTML = `${brandShort()}<span>.</span>`;
  const aboutMark = $('#aboutMark');
  if (aboutMark) aboutMark.innerHTML = `${brandShort()}<span>.</span>`;
  const insider = $('#insiderBadge');
  if (insider) insider.textContent = legacy ? "linOS will NOT comeback we're evoled" : 'TeOS Browser X RELEASE!!!';
  if ($('#legacyBanner')) $('#legacyBanner').hidden = !legacy;
  if ($('#accountDialogTitle')) $('#accountDialogTitle').textContent = legacy ? tr('accountTitle').replaceAll('TeOS', 'linOS') : tr('accountTitle');
  const rebornOpt = $('#customTileTheme option[value="windows8-reborn"]');
  if (rebornOpt) rebornOpt.hidden = legacy;
  const w8Opt = $('#customTileTheme option[value="windows8"]');
  if (w8Opt) w8Opt.textContent = legacy ? 'Metro' : '8 Classic';
  const blendOpt = $('#customTileTheme option[value="blend"]');
  if (blendOpt) blendOpt.textContent = legacy ? 'Mix Design' : 'Light Design';
  applyGlobalTeosReplacement(legacy);
}
function toggleLegacyMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !isLegacy();
  const patch = { legacyMode: next };
  if (next && state.prefs.theme === 'windows8-reborn') patch.theme = 'blend';
  if (next && shortcutTheme === 'windows8-reborn') shortcutTheme = 'blend';
  if (next && wallpaperTheme === 'windows8-reborn') wallpaperTheme = 'blend';
  persistPrefs(patch);
  renderStyles();
  renderTileControls();
  renderWallpaperControls();
  renderAbout();
  toast(next ? 'linOS 1.0 · One System. Every Era' : 'TeOS Browser · That\'s Evolution');
}
function tr(key, vars = {}) { return window.TEOS_I18N ? window.TEOS_I18N.t(state.prefs.lang || 'ru', key, vars) : key; }
function trTile(label) { return window.TEOS_I18N?.tileLabel ? window.TEOS_I18N.tileLabel(state.prefs.lang || 'ru', label) : label; }
function displayProfileName() {
  if (state.account?.nickname) return state.account.nickname;
  if (state.profile?.id === 'default' && (!state.profile.name || state.profile.name === 'Мой профиль')) return tr('myProfile');
  return state.profile?.name || tr('myProfile');
}
function currentLocale() { return tr('locale') || 'ru'; }
function applyI18n() {
  const lang = state.prefs.lang || 'ru';
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach(el => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
  $$('[data-i18n-title]').forEach(el => { el.title = tr(el.dataset.i18nTitle); });
  if ($('#language')) $('#language').value = lang;
  if ($('#deleteSystemBtn')) {
    const key = state.platform === 'win32' ? 'deleteSystemWin' : state.platform === 'linux' ? 'deleteSystemLinux' : 'deleteSystemMac';
    $('#deleteSystemBtn').textContent = tr(key);
  }
}
function esc(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function validColor(value, fallback) { return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback; }
function validImage(value) { return typeof value === 'string' && /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : ''; }
function isHomeUrl(url) { return !url || url === 'about:blank' || url === 'teos://home' || url === 'lin://home'; }
function modKey() { return state.platform === 'darwin' ? '⌘' : 'Ctrl+'; }

function toast(message) {
  const node = $('#toast');
  node.textContent = isLegacy() ? String(message || '').replaceAll('TeOS', 'linOS') : message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2200);
}

/* ===== Overlay & WebContentsView Coordinator ===== */
function hasActiveOverlay() {
  const anyDialog = $$('dialog').some(d => d.open);
  const menuOpen = !$('#themeMenu').classList.contains('hidden');
  const panelOpen = !$('#panel').classList.contains('hidden');
  const crashOpen = !$('#crashOverlay').classList.contains('hidden');
  const dlOpen = !$('#downloadsPopover').classList.contains('hidden');
  const mpOpen = !!($('#mediaPlayerPopover') && !$('#mediaPlayerPopover').classList.contains('hidden'));
  return anyDialog || menuOpen || panelOpen || crashOpen || dlOpen || mpOpen;
}

function syncOverlayState() {
  const active = hasActiveOverlay();
  const dlOnly = !$('#downloadsPopover').classList.contains('hidden')
    && !$$('dialog').some(d => d.open)
    && $('#themeMenu').classList.contains('hidden')
    && $('#panel').classList.contains('hidden')
    && $('#crashOverlay').classList.contains('hidden');
  const topInset = findBarOpen ? 44 : 0;
  document.body.classList.toggle('overlay-open', active);
  document.body.classList.toggle('downloads-popover-only', dlOnly);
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
  document.body.dataset.md3Palette = ['violet', 'ocean', 'emerald', 'rose', 'amber', 'mono'].includes(state.prefs.md3Palette) ? state.prefs.md3Palette : 'violet';
  document.body.dataset.ios26Icons = ['default', 'dark', 'clear', 'tinted'].includes(state.prefs.ios26IconMode) ? state.prefs.ios26IconMode : 'default';
  document.body.style.setProperty('--ios26-tint', validColor(state.prefs.ios26IconTint, '#38bdf8'));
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
  syncIos26LiquidGlass();
}

function syncIos26LiquidGlass() {
  const on = state.prefs.theme === 'ios26';
  const clearIcons = on && (state.prefs.ios26IconMode === 'clear');
  if (window.AppleButtons) {
    window.AppleButtons.grow = 6;
    window.AppleButtons.lean = 6;
  }
  const setGlass = (el, val) => {
    if (!el) return;
    if (on && val) {
      if (el.getAttribute('data-glass') !== val) el.setAttribute('data-glass', val);
    } else if (el.hasAttribute('data-glass')) {
      el.removeAttribute('data-glass');
    }
  };
  const setAppleBtn = (el, extraClasses = []) => {
    if (!el) return;
    if (on) {
      el.classList.add('apple-button', ...extraClasses);
    } else {
      el.classList.remove('apple-button', 'glass', 'round', 'small', 'tinted', ...extraClasses);
      el.style.removeProperty('translate');
      el.style.removeProperty('scale');
      el.style.removeProperty('--press');
    }
  };

  setGlass($('.addressbox'), 'clear');
  setGlass($('#iosDock'), 'clear');
  setGlass($('#ios26SearchPill'), 'button');
  setGlass($('#themeMenu'), 'panel');
  setGlass($('#downloadsPopover'), 'panel');
  setGlass($('#mediaPlayerPopover .teos-player'), 'panel');
  setGlass($('#panel'), 'panel');
  setGlass($('#homeContextMenu'), 'panel');
  $$('.homecolumns > section').forEach(el => setGlass(el, 'panel'));
  $$('.ios26-widget').forEach(el => setGlass(el, 'panel'));
  $$('#start .tile .glyph, #iosDock .dock-tile .glyph').forEach(el => setGlass(el, clearIcons ? 'clear' : ''));

  $$('.navline > .icon, .tabsline > .icon').forEach(el => setAppleBtn(el, ['glass', 'round']));
  setAppleBtn($('#ios26SearchPill'), ['glass']);
  $$('#start .tile, #iosDock .dock-tile').forEach(el => setAppleBtn(el, []));
  $$('#settingsDialog .primary, #whatsNewDialog .primary, #personalizeDialog .primary').forEach(el => setAppleBtn(el, []));
  $$('#settingsDialog .appearance-button, #folderToolbar .folder-create').forEach(el => setAppleBtn(el, ['glass']));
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
    const tabTitle = (!tab.title || tab.title === 'Новая вкладка' || isHomeUrl(tab.url)) ? tr('newTab') : tab.title;
    return `<button class="tab ${active ? 'active' : ''} ${tab.pinned ? 'pinned' : ''} ${tab.isPrivate ? 'private' : ''}" data-id="${esc(tab.id)}" role="tab" title="${esc(tabTitle)}">${icon}${badges}${groupPill}<span class="title">${esc(tabTitle)}</span><span class="close" data-close="${esc(tab.id)}" aria-label="×">×</span></button>`;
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
  if (theme === 'serenity') return serenityTiles;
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
  const presetMap = {
    small: { w: 1, h: 1, preset: 'small' },
    medium: { w: 2, h: 2, preset: 'medium' },
    large: { w: 4, h: 2, preset: 'large' },
    huge: { w: 4, h: 4, preset: 'huge' }
  };
  if (saved.preset && presetMap[saved.preset]) return presetMap[saved.preset];
  if (saved.w === 4 && saved.h === 4) return presetMap.huge;
  if (saved.w === 4 && saved.h === 2) return presetMap.large;
  if (saved.w === 2 && saved.h === 2) return presetMap.huge;
  if (saved.w === 2 && saved.h === 1) return presetMap.large;
  if (saved.w === 1 && saved.h === 1) return presetMap.medium;
  return defaultWidth === 2 ? presetMap.large : presetMap.medium;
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
  const isLegacyMix = mode === 'blend' && isLegacy();
  const tileSourceMode = isLegacyMix ? 'windows8' : mode;
  const assigned = folderedItems(mode);
  const selectedTiles = tilesForTheme(tileSourceMode).filter(entry => !supportsFolders(mode) || !assigned.has(`app:${entry.key}`));

  const heroMeta = {
    windows8: { title: state.prefs.lang === 'ru' ? 'Пуск' : state.prefs.lang === 'uk' ? 'Пуск' : state.prefs.lang === 'zh' ? '开始' : state.prefs.lang === 'ja' ? 'スタート' : 'Start', sub: isLegacy() ? 'One System. Every Era' : '', chip: true, mark: false },
    'windows8-reborn': { title: '8 Reborn', sub: brandSlogan(), chip: true, mark: false },
    classic: { title: 'Windows Classic', sub: brandSlogan(), chip: false, mark: true },
    aero: { title: 'Windows Aero', sub: brandSlogan(), chip: true, mark: false },
    fluent: { title: `${brandShort()} Fluent`, sub: brandSlogan(), chip: true, mark: false },
    mavericks: { title: 'OS X Mavericks', sub: brandSlogan(), chip: false, mark: true },
    yosemite: { title: 'OS X Yosemite', sub: brandSlogan(), chip: false, mark: false },
    macos9: { title: 'Mac OS 9', sub: brandSlogan(), chip: false, mark: true },
    serenity: { title: 'SerenityOS', sub: 'anon@courage:~ · Classic Unix Desktop', chip: false, mark: true },
    ios7: { title: brandName(), sub: brandSlogan(), chip: false, mark: false },
    ios26: { title: `${brandShort()} · Liquid Glass`, sub: brandSlogan(), chip: false, mark: false },
    blend: isLegacyMix ? { title: 'linOS Mix', sub: 'Windows 8 Metro × OS X Yosemite', chip: true, mark: false } : null,
    material: { title: 'Material 3 Expressive', sub: brandSlogan(), chip: true, mark: false }
  }[mode];

  if (heroMeta) {
    $('#homeTitle').textContent = heroMeta.title;
    $('#homeSubtitle').textContent = heroMeta.sub;
    $('.profile-chip').hidden = !heroMeta.chip;
    $('.linmark').hidden = !heroMeta.mark;
  } else {
    $('#homeTitle').innerHTML = esc(tr('welcomeTitle', { product: brandName() })).replaceAll('\n', '<br>');
    $('#homeSubtitle').textContent = brandSlogan();
    $('.profile-chip').hidden = true;
    $('.linmark').hidden = false;
  }
  const profileLabel = displayProfileName();
  const avatarText = profileLabel.slice(0, 1).toUpperCase();
  $('.profile-chip .profile-avatar').textContent = avatarText;
  $('.profile-chip span:last-child').textContent = profileLabel;

  const isMetroGrid = mode === 'windows8' || mode === 'windows8-reborn' || isLegacyMix;
  const shortTime = new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit' }).format(date);
  const weekdayLong = new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(date);
  const osTopBar = $('#osTopBar');
  if (osTopBar) {
    if (mode === 'mavericks' || mode === 'yosemite') {
      osTopBar.innerHTML = `<div class="os-bar-left"><span class="os-apple"></span><b>Finder</b><span>File</span><span>Edit</span><span>View</span><span>Go</span><span>Window</span><span>Help</span></div><div class="os-bar-right"><span>Wi-Fi</span><span>99%</span><span>${esc(shortTime)}</span><span>⌕</span></div>`;
    } else if (mode === 'macos9') {
      osTopBar.innerHTML = `<div class="os-bar-left"><span class="os-apple-rainbow"></span><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Special</span><span>Help</span></div><div class="os-bar-right"><span>${esc(shortTime)}</span><span class="os-finder-badge">Finder</span></div>`;
    } else if (mode === 'ios7') {
      osTopBar.innerHTML = `<div class="os-bar-left"><span>●●●●○ Wi-Fi</span></div><div class="os-bar-center"><b>${esc(shortTime)}</b></div><div class="os-bar-right"><span>100% ▮</span></div>`;
    } else if (mode === 'ios26') {
      osTopBar.innerHTML = `<div class="os-bar-left"><b>${esc(shortTime)}</b></div><div class="os-bar-right"><span>▁▃▅▇ Wi-Fi · 100%</span></div>`;
    } else if (isLegacyMix) {
      osTopBar.innerHTML = `<div class="os-bar-left"><span class="os-apple"></span><b>linOS Mix</b><span>File</span><span>Edit</span><span>View</span><span>Start</span><span>Window</span><span>Help</span></div><div class="os-bar-right"><span>Wi-Fi</span><span>99%</span><span>${esc(shortTime)}</span><span>⌕</span></div>`;
    } else {
      osTopBar.innerHTML = '';
    }
  }
  const ios26Widgets = $('#ios26Widgets');
  if (ios26Widgets) {
    if (mode === 'ios26') {
      const bmCount = readBookmarks().length;
      ios26Widgets.innerHTML = `
        <div class="ios26-widget ios26-widget-weather">
          <div class="ios26-w-top">${esc(brandShort())} <span>▸</span></div>
          <div class="ios26-w-temp">${esc(shortTime)}</div>
          <div class="ios26-w-sub">Liquid Glass · ${esc(state.prefs.ios26IconMode || 'default')}</div>
        </div>
        <div class="ios26-widget ios26-widget-cal">
          <div class="ios26-w-day">${esc(weekdayLong.toUpperCase())}</div>
          <div class="ios26-w-num">${date.getDate()}</div>
          <div class="ios26-w-sub">${bmCount ? `${bmCount} ${esc(tr('bookmarks').toLowerCase())}` : esc(tr('emptyBookmarksHint'))}</div>
        </div>`;
    } else if (mode === 'fluent') {
      ios26Widgets.innerHTML = `
        <button type="button" class="win11-search-bar" data-focus-address="true"><span>⌕</span><span>${esc(tr('addressPlaceholder'))}</span></button>
        <div class="win11-section-row"><b>Pinned</b><button type="button" class="win11-pill-btn" data-open-os-menu="true">All apps ›</button></div>`;
    } else if (mode === 'aero') {
      ios26Widgets.innerHTML = `
        <div class="aero-gadget aero-clock-gadget">
          <div class="aero-clock-face"><span class="aero-clock-time">${esc(shortTime)}</span><span class="aero-clock-day">${esc(weekdayLong)}</span></div>
        </div>
        <div class="aero-sticky-note">
          <b>${esc(brandName())}</b>
          <span>Windows 7 Aero Glass · ${esc(brandVersion())}</span>
        </div>`;
    } else {
      ios26Widgets.innerHTML = '';
    }
  }
  const osTaskbar = $('#osTaskbar');
  if (osTaskbar) {
    const shortDate = new Intl.DateTimeFormat(currentLocale(), { day: '2-digit', month: '2-digit', year: '2-digit' }).format(date);
    if (mode === 'classic') {
      osTaskbar.innerHTML = `<button type="button" class="os-start-btn" data-open-os-menu="true"><span class="win-flag">⊞</span><b>Start</b></button><div class="os-task-items"><span class="os-task-pill active">${esc(brandName())}</span><span class="os-task-pill">${esc(state.prefs.classicBanner || 'Windows 2000 Pro')}</span></div><div class="os-tray"><span>🔊</span><span>${esc(shortTime)}</span></div>`;
    } else if (mode === 'serenity') {
      osTaskbar.innerHTML = `<button type="button" class="os-start-btn serenity-start" data-open-os-menu="true"><span class="serenity-dot">🐞</span><b>Serenity</b></button><div class="os-task-items"><span class="os-task-pill active">${esc(brandName())}</span><span class="os-task-pill">anon@courage:~</span></div><div class="os-tray"><span class="serenity-meter"><i></i></span><span>${esc(shortTime)}</span></div>`;
    } else if (mode === 'aero') {
      osTaskbar.innerHTML = `
        <button type="button" class="aero-start-orb" data-open-os-menu="true" title="Start"><span></span><span></span><span></span><span></span></button>
        <div class="aero-tb-apps">
          <button type="button" class="aero-tb-item active" data-focus-address="true" title="${esc(brandName())}">🌐</button>
          <button type="button" class="aero-tb-item" data-open-os-menu="true" title="${esc(tr('bookmarks'))}">📁</button>
          <button type="button" class="aero-tb-item" data-open-os-settings="true" title="${esc(tr('settings'))}">⚙</button>
        </div>
        <div class="aero-tb-tray">
          <span>▴</span><span>📶</span><span>🔊</span>
          <div class="aero-tray-clock"><b>${esc(shortTime)}</b><span>${esc(shortDate)}</span></div>
          <span class="aero-show-desktop" title="Show desktop"></span>
        </div>`;
    } else if (mode === 'fluent') {
      osTaskbar.innerHTML = `
        <div class="fluent-tb-left"></div>
        <div class="fluent-tb-center">
          <button type="button" class="fluent-start-btn" data-open-os-menu="true" title="Start"><span></span><span></span><span></span><span></span></button>
          <button type="button" class="fluent-tb-btn" data-focus-address="true" title="${esc(tr('searchPrefix'))}">⌕</button>
          <button type="button" class="fluent-tb-btn" data-open-os-menu="true" title="${esc(tr('menuTitle'))}">❐</button>
          <button type="button" class="fluent-tb-btn active" data-focus-address="true" title="${esc(brandName())}">🌐</button>
          <button type="button" class="fluent-tb-btn" data-open-os-settings="true" title="${esc(tr('settings'))}">⚙</button>
        </div>
        <div class="fluent-tb-right"><span>▴</span><span>📶</span><span>🔊</span><div class="fluent-tray-clock"><b>${esc(shortTime)}</b><span>${esc(shortDate)}</span></div></div>`;
    } else if (mode === 'macos9') {
      osTaskbar.innerHTML = `<div class="os9-control-strip"><button type="button" data-open-os-menu="true"></button><button type="button" data-open-os-settings="true">⚙</button><span>🔊</span><span>🖥</span><span>▤</span></div><div class="os9-window-tabs"><button type="button" data-open-os-menu="true">${esc(brandName())}</button><button type="button" data-open-os-settings="true">Control Panels</button></div>`;
    } else {
      osTaskbar.innerHTML = '';
    }
  }

  $('#tiles').className = `tiles ${mode}-tiles`;
  $('#tiles').innerHTML = selectedTiles.map((entry, index) => {
    const { item, key, custom } = entry;
    const [rawLabel, glyph, color, query, span, dateTile] = item;
    const label = custom ? rawLabel : trTile(rawLabel);
    const isSettings = query === 'browser-settings';
    const target = tileTarget(mode, entry);
    const appearance = state.prefs.tileAppearance?.[key] || {};
    const bgColor = validColor(appearance.color, color);
    const bgImage = validImage(appearance.backgroundImage);
    const iconImage = validImage(appearance.iconImage);
    const iconSize = ['small', 'medium', 'large'].includes(appearance.iconSize) ? appearance.iconSize : 'medium';
    const iconShape = ['auto', 'circle', 'squircle', 'pill', 'leaf', 'cookie', 'arch'].includes(appearance.iconShape) ? appearance.iconShape : 'auto';
    const tileShape = ['rounded', 'pill', 'squircle', 'leaf', 'arch', 'cut'].includes(appearance.tileShape) ? appearance.tileShape : 'rounded';
    const tileSize = tileSizeFor(tileSourceMode, key, span === 2 ? 2 : 1);
    const gridStyle = isMetroGrid ? `grid-column:span ${tileSize.w};grid-row:span ${tileSize.h};` : '';
    const classes = [tileSize.preset === 'large' || tileSize.preset === 'huge' ? 'wide' : '', dateTile === 'date' ? 'live-date' : '', bgImage ? 'has-tile-background' : '', iconImage ? 'has-custom-icon' : ''].filter(Boolean).join(' ');
    const shownGlyph = dateTile === 'date'
      ? `<span class="date-number">${date.getDate()}</span><span class="date-weekday">${new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(date)}</span>`
      : esc(glyph);
    const iconContent = iconImage ? `<img class="custom-app-icon" src="${iconImage}" alt="">` : shownGlyph;
    return `<button class="tile ${classes}" draggable="true" title="${esc(label)}" style="--tile-accent:${color};--tile-custom-bg:${bgColor};--tile-background-image:${bgImage ? `url('${bgImage}')` : 'none'};--tile-index:${index};${gridStyle}" ${isSettings ? 'data-action="browser-settings"' : ''} ${custom ? 'data-custom-tile="true"' : ''} data-tile-key="${key}" data-tile-height="${tileSize.h}" data-metro-size="${tileSize.preset}" data-icon-size="${iconSize}" data-icon-shape="${iconShape}" data-tile-shape="${tileShape}" data-tile="${esc(isSettings ? '' : target)}"><span class="glyph">${iconContent}</span><span class="label">${esc(label)}</span></button>`;
  }).join('') + foldersFor(mode).map(folder => folderTileMarkup(mode, folder)).join('') + `<button class="tile create-tile" data-action="create-tile" data-tile=""><span class="glyph">＋</span><span class="label">${esc(tr('customTile'))}</span></button>`;

  $('#folderToolbar').hidden = !supportsFolders(mode);

  const showDock = DOCK_THEMES.includes(mode) || isLegacyMix;
  const dockCount = mode === 'ios7' ? 4 : 5;
  const dockSource = isLegacyMix ? 'yosemite' : mode;
  const dock = showDock ? tilesForTheme(dockSource).filter(entry => !entry.custom && !assigned.has(`app:${entry.key}`)).slice(0, dockCount) : [];
  $('#iosDock').classList.toggle('visible', showDock);
  $('#iosDock').innerHTML = dock.map(entry => {
    const { item, key } = entry;
    const [rawLabel, glyph, color, query] = item;
    const label = trTile(rawLabel);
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
  syncIos26LiquidGlass();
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
  const profileName = displayProfileName();
  const ver = brandVersion();
  const bName = brandName();
  const bShort = brandShort();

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
    { action: 'admin-panel', icon: '🔐', label: tr('adminPanelBtn').replace(/^🔐\s*/, ''), key: '' },
    { action: 'settings', icon: '⚙', label: tr('settings'), key: `${k},` },
    { action: 'about', icon: 'ℹ', label: isLegacy() ? `О ${bName} ${ver}` : tr('menuAbout', { version: ver }), key: '' }
  ];

  const renderItem = item => item.sep
    ? '<div class="menu-sep"></div>'
    : `<button type="button" class="menu-item" data-menu-action="${item.action}" ${item.disabled ? 'disabled' : ''}><span class="menu-icon">${item.icon}</span><span class="menu-label">${esc(item.label)}</span>${item.key ? `<kbd class="menu-key">${esc(item.key)}</kbd>` : ''}</button>`;

  if (theme === 'windows8') {
    menu.innerHTML = `
      <div class="charms-clock">
        <div class="charms-time">${esc(timeStr)}</div>
        <div class="charms-date">${esc(dateStr)}</div>
        <div class="charms-ver">${esc(bShort)} ${esc(ver)}</div>
      </div>
      <div class="charms-rail">
        <div class="menu-header"><span>${esc(tr('charmsTitle'))}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
        <div class="menu-list">${mainItems.map(renderItem).join('')}</div>
        ${zoomControls}
      </div>`;
  } else if (theme === 'classic') {
    const rawBanner = state.prefs.classicBanner || 'Windows 2000 Pro';
    const bannerHtml = rawBanner === '__browser__'
      ? `${esc(bName)} <b>${esc(ver)}</b>`
      : esc(rawBanner);
    menu.innerHTML = `
      <div class="classic-start-layout">
        <div class="classic-start-banner"><span>${bannerHtml}</span></div>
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
      <div class="menu-header"><span>${esc(bName)}</span><span class="menu-ver">${esc(ver)}</span><button type="button" class="icon small" data-menu-action="close">×</button></div>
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
      mavericks: bName,
      yosemite: bName,
      macos9: bShort,
      blend: bName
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
  if (!name) { toast(tr('toastEnterFolderName')); return; }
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

/* ===== Floating Downloads Popover (near toolbar icon) ===== */
function renderDownloadsPopover() {
  const pop = $('#downloadsPopover');
  if (pop.classList.contains('hidden')) return;
  pop.innerHTML = `
    <div class="downloads-pop-head">
      <span>${esc(tr('downloads'))}</span>
      <button type="button" class="icon small" id="closeDownloadsPop">×</button>
    </div>
    <div class="downloads-pop-list">
      ${state.downloads.map(item => {
        const pct = item.total ? Math.min(100, Math.round((item.received / item.total) * 100)) : (item.state === 'Готово' ? 100 : 0);
        return `<div class="dl-item">
          <div class="dl-main">
            <div class="dl-name" title="${esc(item.name)}">${esc(item.name)}</div>
            <div class="dl-meta">${esc(item.state)}${item.total ? ` · ${pct}%` : ''}</div>
            ${item.state === 'Загружается' ? `<div class="dl-bar"><div style="width:${pct}%"></div></div>` : ''}
          </div>
          <button type="button" class="textbutton" data-file="${esc(item.path)}">${esc(tr('showInFolder'))}</button>
        </div>`;
      }).join('') || `<p class="panel-empty">${esc(tr('panelDownloadsEmpty'))}</p>`}
    </div>`;
}

function openDownloadsPopover() {
  closeThemeMenu(false);
  closePanel(false);
  const pop = $('#downloadsPopover');
  const btn = $('#downloadsButton');
  if (btn) {
    const rect = btn.getBoundingClientRect();
    pop.style.right = `${Math.max(10, Math.round(window.innerWidth - rect.right - 8))}px`;
  }
  pop.classList.remove('hidden');
  renderDownloadsPopover();
  syncOverlayState();
}

function closeDownloadsPopover(sync = true) {
  $('#downloadsPopover').classList.add('hidden');
  if (sync) syncOverlayState();
}

function toggleDownloadsPopover() {
  if ($('#downloadsPopover').classList.contains('hidden')) openDownloadsPopover();
  else closeDownloadsPopover();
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
  applyLegacyBranding();
  renderTabs();
  const ver = brandVersion();
  $('#settingsBrand').textContent = isLegacy() ? 'linOS Browser · One System. Every Era' : tr('settingsBrand', { product: brandName() });
  $('#settingsFooter').textContent = `${brandName()} ${ver} · Chromium`;
  const tab = state.tabs.find(item => item.id === state.selectedId);
  const addr = $('#address');
  if (document.activeElement !== addr) addr.value = state.address || '';
  $('#privateBadge').hidden = !tab?.isPrivate;
  $('#security').textContent = (state.address || '').startsWith('https:') ? '🔒' : '◇';
  const zoomNote = state.zoom && state.zoom !== 100 ? ` · ${state.zoom}%` : '';
  const defaultIdle = isLegacy() ? 'One System. Every Era' : (state.profile?.id === 'default' && state.profile?.name === 'Мой профиль' ? tr('defaultStatus') : (state.profile?.name || tr('defaultStatus')));
  $('#status').textContent = tab?.loading
    ? tr('loading')
    : (tab?.group ? `${tr('groupPrefix')}: ${tab.group}${zoomNote}` : `${state.profile?.guest ? tr('guestMode') : defaultIdle}${zoomNote}`);
  $('#profileButton').title = state.profile?.guest ? tr('guestMode') : `${tr('profilePrefix')}: ${displayProfileName()}`;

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
  if (!$('#downloadsPopover').classList.contains('hidden')) renderDownloadsPopover();
  if (!$('#themeMenu').classList.contains('hidden')) renderThemeMenu();
  if ($('#settingsDialog').open) { renderStyles(); renderAbout(); renderTileControls(); renderWallpaperControls(); renderProfileList(); }
  if ($('#classicBannerRow')) {
    $('#classicBannerRow').hidden = state.prefs.theme !== 'classic';
    $('#classicBannerSelect').value = state.prefs.classicBanner || 'Windows 2000 Pro';
  }
  if ($('#md3PaletteRow')) {
    $('#md3PaletteRow').hidden = state.prefs.theme !== 'material';
    const curPal = state.prefs.md3Palette || 'violet';
    $$('#md3PaletteChoices [data-md3-palette]').forEach(btn => btn.classList.toggle('active', btn.dataset.md3Palette === curPal));
  }
  if ($('#ios26IconRow')) {
    $('#ios26IconRow').hidden = state.prefs.theme !== 'ios26';
    const curMode = state.prefs.ios26IconMode || 'default';
    $$('#ios26IconChoices [data-ios26-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.ios26Mode === curMode));
    if ($('#ios26TintRow')) $('#ios26TintRow').hidden = curMode !== 'tinted';
    if ($('#ios26TintColor')) $('#ios26TintColor').value = validColor(state.prefs.ios26IconTint, '#38bdf8');
  }
  applyGlobalTeosReplacement(isLegacy());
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
  if (list.some(page => page.url === item.url)) { toast(tr('toastBookmarkExists')); return; }
  list.unshift(item);
  writeBookmarks(list);
  update();
  toast(tr('toastBookmarkSaved'));
  queueAccountSync();
}
function removeBookmark(url) {
  writeBookmarks(bookmarks().filter(page => page.url !== url));
  update();
  toast(tr('toastBookmarkRemoved'));
  queueAccountSync();
}

/* ===== Settings, Themes & Customization ===== */
function renderStyles() {
  const legacy = isLegacy();
  const list = styleData
    .filter(item => !legacy || item.id !== 'windows8-reborn')
    .map(item => {
      const translatedNote = tr(`themeNote_${item.id}`);
      const note = translatedNote !== `themeNote_${item.id}` ? translatedNote : item.note;
      if (!legacy) return { ...item, note };
      if (item.id === 'windows8') return { ...item, name: 'Metro', note: tr('themeNote_legacyMetro') };
      if (item.id === 'blend') return { ...item, name: 'Mix Design', note: tr('themeNote_legacyMix') };
      return { ...item, note };
    });
  const cardMeta = legacy
    ? { name: LEGACY_CARD_AFTER.name, note: tr('themeNote_legacyAfter') }
    : { name: LEGACY_CARD_BEFORE.name, note: tr('themeNote_legacyBefore') };
  const legacyCard = `<button class="stylechoice stylechoice-legacy ${legacy ? 'active' : ''}" data-style="legacy"><b>${esc(cardMeta.name)}</b>${esc(cardMeta.note)}</button>`;
  $('#styles').innerHTML = list.map(item => `<button class="stylechoice ${state.prefs.theme === item.id ? 'active' : ''}" data-style="${item.id}"><b>${esc(item.name)}</b>${esc(item.note)}</button>`).join('') + legacyCard;
  applyGlobalTeosReplacement(legacy);
}

function renderThemeInspector() {
  const beforeNote = tr('themeNote_legacyBefore');
  const afterNote = tr('themeNote_legacyAfter');
  const legacyItemHtml = `
    <div class="inspector-item inspector-legacy">
      <div class="inspector-head">
        <b>TeOS Legacy → linOS Classic</b>
        <code>id: legacy</code>
        <button type="button" class="appearance-button" data-inspector-apply="legacy">${esc(isLegacy() ? tr('disableBtn') : tr('enableBtn'))}</button>
      </div>
      <div class="inspector-row"><b>${esc(LEGACY_CARD_BEFORE.name)}</b> — ${esc(beforeNote)}</div>
      <div class="inspector-row"><b>${esc(LEGACY_CARD_AFTER.name)}</b> — ${esc(afterNote)}</div>
      <div class="inspector-row"><b>${esc(LEGACY_CARD_AFTER.name)}</b> — ${esc(afterNote.replaceAll('TeOS', 'linOS'))}</div>
    </div>`;
  const itemsHtml = styleData.map(item => {
    const noteKey = `themeNote_${item.id}`;
    const note = tr(noteKey) !== noteKey ? tr(noteKey) : item.note;
    return `
    <div class="inspector-item">
      <div class="inspector-head">
        <b>${esc(item.name)}</b>
        <code>id: ${esc(item.id)}</code>
        <button type="button" class="appearance-button" data-inspector-apply="${esc(item.id)}">${esc(tr('applyBtn'))}</button>
      </div>
      <div class="inspector-row">${esc(note)}</div>
    </div>`;
  }).join('');
  $('#themeInspectorList').innerHTML = legacyItemHtml + itemsHtml;
}

function openThemeInspector() {
  renderThemeInspector();
  openDialog($('#themeInspectorDialog'));
}

function renderAbout() {
  const names = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' };
  const platform = names[state.platform] || state.platform || '—';
  $('#aboutPlatform').textContent = platform;
  if (isLegacy()) {
    $('#aboutRelease').textContent = 'linOS-Browser 1.0-Release';
    $('#aboutLead').textContent = 'One System. Every Era — классический браузер эпохи linOS 1.0.';
    $('#aboutVersion').textContent = '1.0-Release';
    $('#aboutReleaseRow').textContent = 'linOS 1.0 · First Release';
    $('#aboutCodename').textContent = 'linBrowser_1.0_legacy';
    $('#aboutWhatBody').textContent = 'linOS Browser объединяет браузерный движок Chromium с собственным интерфейсом, стартовой страницей и темами Metro, Mix Design, Classic Windows и iOS 7.';
    $('#aboutNewTitle').textContent = 'Список изменений linOS-Browser 1.0-Release';
    $('#aboutNewBody').textContent = 'Первый релиз linOS Browser: темы Metro и Mix Design, стартовый экран с плитками, профили, локальные закладки, блокировщик рекламы и слоган «One System. Every Era».';
    return;
  }
  $('#aboutRelease').textContent = state.releaseLabel || 'TeOS Browser 1.0 X Remake';
  $('#aboutLead').textContent = tr('aboutLead');
  $('#aboutVersion').textContent = state.version || '1.0 X Remake';
  $('#aboutReleaseRow').textContent = state.version || '1.0 X Remake';
  $('#aboutCodename').textContent = state.buildCodename || '—';
  $('#aboutWhatBody').textContent = tr('aboutWhatBody');
  $('#aboutNewTitle').textContent = tr('aboutNewTitle');
  $('#aboutNewBody').textContent = tr('aboutNewBody');
}

function showSettingsPage(page) {
  const isProfiles = page === 'profiles';
  const isAbout = page === 'about';
  const isCredits = page === 'credits';
  const isGeneral = !isProfiles && !isAbout && !isCredits;
  $('#settingsGeneral').hidden = !isGeneral;
  $('#settingsProfiles').hidden = !isProfiles;
  $('#settingsAbout').hidden = !isAbout;
  $('#settingsCredits').hidden = !isCredits;
  $('#settingsDialog [data-settings-page="general"]').classList.toggle('active', isGeneral);
  $('#settingsDialog [data-settings-page="profiles"]').classList.toggle('active', isProfiles);
  $('#settingsDialog [data-settings-page="about"]').classList.toggle('active', isAbout);
  $('#settingsDialog [data-settings-page="credits"]').classList.toggle('active', isCredits);
  if (isProfiles) renderProfileList();
  if (isAbout) renderAbout();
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
  $('#wallpaperThemeTabs').innerHTML = visibleThemeTabs()
    .map(([id, label]) => `<button class="shortcut-theme-tab ${wallpaperTheme === id ? 'active' : ''}" data-wallpaper-theme="${id}">${esc(label)}</button>`)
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
    serenity: '#575757',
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
  $('#shortcutThemeTabs').innerHTML = visibleThemeTabs()
    .map(([id, label]) => `<button class="shortcut-theme-tab ${shortcutTheme === id ? 'active' : ''}" data-shortcut-theme="${id}">${esc(label)}</button>`)
    .join('');
  $('#customTileTheme option[value="material"]').disabled = !materialUnlocked;
  const entries = tilesForTheme(shortcutTheme, true);
  const hiddenTiles = state.prefs.hiddenTiles?.[shortcutTheme] || [];
  const sizable = ['windows8', 'windows8-reborn'].includes(shortcutTheme);
  const md3Customizable = shortcutTheme === 'material';
  $('#shortcutSettings').innerHTML = entries.map(({ item, key, custom, record, index }) => {
    const rawLabel = item[0];
    const label = custom ? rawLabel : trTile(rawLabel);
    const defaultUrl = custom ? record.url : shortcutDefault(shortcutTheme, index, item);
    const value = state.prefs.tileTargets?.[key] || defaultUrl;
    const isLocked = defaultUrl === 'browser-settings';
    const hidden = hiddenTiles.includes(key);
    const choices = [[`${tr('searchPrefix')}: ${label}`, defaultUrl], ...(serviceChoices[categoryFor(rawLabel)] || [])];
    const selected = choices.findIndex(([, url]) => url === value);
    const isCustom = !isLocked && selected < 0;
    const paint = state.prefs.tileAppearance?.[key] || {};
    const paintColor = validColor(paint.color, item[2]);
    const hasBackground = !!validImage(paint.backgroundImage);
    const hasIcon = !!validImage(paint.iconImage);
    const iconSize = ['small', 'medium', 'large'].includes(paint.iconSize) ? paint.iconSize : 'medium';
    const iconShape = ['auto', 'circle', 'squircle', 'pill', 'leaf', 'cookie', 'arch'].includes(paint.iconShape) ? paint.iconShape : 'auto';
    const tileShape = ['rounded', 'pill', 'squircle', 'leaf', 'arch', 'cut'].includes(paint.tileShape) ? paint.tileShape : 'rounded';
    const tileSize = tileSizeFor(shortcutTheme, key, item[4] === 2 ? 2 : 1);
    const sizeValue = tileSize.preset;
    return `<div class="shortcut-card ${hidden ? 'tile-hidden' : ''}"><div class="shortcut-row"><span class="shortcut-label">${esc(label)}</span><select data-shortcut="${key}" ${isLocked ? 'disabled' : ''}>${choices.map(([name, url], i) => `<option value="${esc(url)}" ${!isCustom && i === (selected < 0 ? 0 : selected) ? 'selected' : ''}>${esc(name)}</option>`).join('')}<option value="__custom__" ${isCustom ? 'selected' : ''}>${esc(tr('customAddressOpt'))}</option></select></div><div class="appearance-row">${sizable ? `<label class="size-control">${esc(tr('sizeLabel'))} <select data-tile-size="${key}"><option value="small" ${sizeValue === 'small' ? 'selected' : ''}>${esc(tr('tileSizeSmall'))}</option><option value="medium" ${sizeValue === 'medium' ? 'selected' : ''}>${esc(tr('tileSizeMedium'))}</option><option value="large" ${sizeValue === 'large' ? 'selected' : ''}>${esc(tr('tileSizeLarge'))}</option><option value="huge" ${sizeValue === 'huge' ? 'selected' : ''}>${esc(tr('tileSizeHuge'))}</option></select></label>` : ''}${md3Customizable ? `<label class="size-control">${esc(tr('iconSizeLabel'))} <select data-tile-icon-size="${key}"><option value="small" ${iconSize === 'small' ? 'selected' : ''}>${esc(tr('iconSmall'))}</option><option value="medium" ${iconSize === 'medium' ? 'selected' : ''}>${esc(tr('iconMedium'))}</option><option value="large" ${iconSize === 'large' ? 'selected' : ''}>${esc(tr('iconLarge'))}</option></select></label><label class="size-control">${esc(tr('iconShapeLabel'))} <select data-tile-icon-shape="${key}"><option value="auto" ${iconShape === 'auto' ? 'selected' : ''}>${esc(tr('shapeAuto'))}</option><option value="circle" ${iconShape === 'circle' ? 'selected' : ''}>${esc(tr('shapeCircle'))}</option><option value="squircle" ${iconShape === 'squircle' ? 'selected' : ''}>${esc(tr('shapeSquircle'))}</option><option value="pill" ${iconShape === 'pill' ? 'selected' : ''}>${esc(tr('shapePill'))}</option><option value="leaf" ${iconShape === 'leaf' ? 'selected' : ''}>${esc(tr('shapeLeaf'))}</option><option value="cookie" ${iconShape === 'cookie' ? 'selected' : ''}>${esc(tr('shapeCookie'))}</option><option value="arch" ${iconShape === 'arch' ? 'selected' : ''}>${esc(tr('shapeArch'))}</option></select></label><label class="size-control">${esc(tr('tileShapeLabel'))} <select data-tile-shape-select="${key}"><option value="rounded" ${tileShape === 'rounded' ? 'selected' : ''}>${esc(tr('tileShapeRounded'))}</option><option value="pill" ${tileShape === 'pill' ? 'selected' : ''}>${esc(tr('tileShapePill'))}</option><option value="squircle" ${tileShape === 'squircle' ? 'selected' : ''}>${esc(tr('tileShapeSquircle'))}</option><option value="leaf" ${tileShape === 'leaf' ? 'selected' : ''}>${esc(tr('tileShapeLeaf'))}</option><option value="arch" ${tileShape === 'arch' ? 'selected' : ''}>${esc(tr('tileShapeArch'))}</option><option value="cut" ${tileShape === 'cut' ? 'selected' : ''}>${esc(tr('tileShapeCut'))}</option></select></label>` : ''}<label class="color-control"><input type="color" value="${paintColor}" data-tile-color="${key}"><span>${esc(tr('colorLabel'))}</span></label><button class="appearance-button ${hasBackground ? 'chosen' : ''}" data-tile-background="${key}">${esc(tr('bgBtn'))}${hasBackground ? ' ✓' : ''}</button><button class="appearance-button ${hasIcon ? 'chosen' : ''}" data-app-icon="${key}">${esc(tr('iconBtn'))}${hasIcon ? ' ✓' : ''}</button>${custom ? `<button class="appearance-button delete-tile" data-delete-tile="${record.id}">${esc(tr('deleteBtn'))}</button>` : `<button class="appearance-button" data-${hidden ? 'restore' : 'hide'}-tile="${key}" data-theme="${shortcutTheme}">${esc(hidden ? tr('restoreBtn') : tr('hideBtn'))}</button>`}<button class="appearance-button reset-appearance" data-reset-appearance="${key}">${esc(tr('reset'))}</button></div></div>`;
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
  toast(tr('toastTileCreated'));
}

function renderProfileList() {
  $('#profileList').innerHTML = (state.profiles || []).map(item => {
    const shown = (item.id === 'default' && item.name === 'Мой профиль') ? tr('myProfile') : item.name;
    return `<button class="profile-option ${item.id === state.profile?.id ? 'active' : ''}" data-profile-id="${esc(item.id)}"><span class="profile-avatar">${esc(shown.slice(0, 1).toUpperCase())}</span><span>${esc(shown)}</span>${item.id === state.profile?.id ? `<span class="profile-current">${esc(tr('currentTag'))}</span>` : ''}</button>`;
  }).join('');
}

function showProfiles() {
  openSettings('profiles');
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
  const keys = ['lang', 'engine', 'theme', 'dark', 'legacyMode', 'classicBanner', 'md3Palette', 'ios26IconMode', 'ios26IconTint', 'home', 'restore', 'tileTargets', 'tileAppearance', 'themeBackgrounds', 'tileOrder', 'tileSizes', 'folders', 'hiddenTiles', 'customTiles', 'blockAds'];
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
  $('#openAccount').textContent = signedIn ? `Аккаунт: ${state.account.nickname}` : (isLegacy() ? 'Войти в аккаунт linOS Browser' : tr('signInAccount'));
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
let whatsNewChecked = false;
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
  if (!whatsNewChecked) {
    whatsNewChecked = true;
    if (!state.prefs.seenWhatsNewX) {
      setTimeout(() => openWhatsNew(), 350);
    }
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
$('#back').onclick = () => { closePanel(false); closeThemeMenu(false); closeDownloadsPopover(false); send('back'); };
$('#forward').onclick = () => { closePanel(false); closeThemeMenu(false); closeDownloadsPopover(false); send('forward'); };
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
  if (!tab?.url) { toast(tr('toastOpenSiteToBookmark')); return; }
  if (readBookmarks().some(b => b.url === tab.url)) removeBookmark(tab.url);
  else saveBookmark({ title: tab.title, url: tab.url });
};

$('#historyButton').onclick = () => openPanel('history');
$('#bookmarksButton').onclick = () => openPanel('bookmarks');
$('#downloadsButton').onclick = toggleDownloadsPopover;
$('#mediaPlayerButton').onclick = () => {
  closeDownloadsPopover();
  closeThemeMenu();
  window.TeosMediaPlayer?.toggle();
};
window.addEventListener('teos-overlay-changed', syncOverlayState);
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
    case 'downloads': openDownloadsPopover(); break;
    case 'pip': send('picture-in-picture'); break;
    case 'profiles': showProfiles(); break;
    case 'admin-panel': send('admin-panel'); break;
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
$('#createProfile').onclick = () => {
  const name = $('#profileName').value.trim();
  if (!name) { toast(tr('toastEnterProfileName')); return; }
  $('#profileName').value = '';
  closeDialog($('#settingsDialog'));
  send('create-profile', { name });
};
$('#guestProfile').onclick = () => { closeDialog($('#settingsDialog')); send('guest-profile'); };
$('#profileList').addEventListener('click', event => {
  const button = event.target.closest('[data-profile-id]');
  if (button) { closeDialog($('#settingsDialog')); send('switch-profile', { id: button.dataset.profileId }); }
});

$('#closeCreateTile').onclick = () => closeDialog($('#createTileDialog'));
$('#saveCustomTile').onclick = saveCustomTile;
$('#customTileUrl').addEventListener('keydown', event => { if (event.key === 'Enter') saveCustomTile(); });

$('#openAccount').onclick = () => { closeDialog($('#settingsDialog')); openAccountDialog(); };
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
  toast(tr('toastGroupUpdated'));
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
  if (!url || !['http:', 'https:'].includes(url.protocol)) { toast(tr('toastInvalidUrl')); return; }
  saveTileTarget(pendingCustomUrlKey, url.href);
  closeDialog($('#customUrlDialog'));
  toast(tr('toastTileUrlSaved'));
};
$('#customUrlInput').addEventListener('keydown', event => { if (event.key === 'Enter') $('#saveCustomUrl').click(); });

/* ===== Panel & Home Events ===== */
$('#panel').addEventListener('click', event => {
  if (event.target.closest('#closePanel')) { closePanel(); return; }
  if (event.target.closest('#clearHistoryPanel')) { send('clear-history'); toast(tr('toastHistoryCleared')); return; }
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
$('#deleteFolderButton').onclick = () => { deleteFolder(viewingFolderId); closeDialog($('#folderViewDialog')); toast(tr('toastFolderDeleted')); };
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
  if (choice.dataset.style === 'legacy') { toggleLegacyMode(); return; }
  selectTheme(choice.dataset.style);
});
$('#exitLegacyBtn').onclick = () => toggleLegacyMode(false);
$('#themeInspectorBtn').onclick = openThemeInspector;
$('#closeThemeInspector').onclick = () => closeDialog($('#themeInspectorDialog'));
$('#themeInspectorList').addEventListener('click', event => {
  const btn = event.target.closest('[data-inspector-apply]');
  if (!btn) return;
  const target = btn.dataset.inspectorApply;
  if (target === 'legacy') {
    toggleLegacyMode();
    renderThemeInspector();
    return;
  }
  if (isLegacy() && target === 'windows8-reborn') toggleLegacyMode(false);
  selectTheme(target);
  renderThemeInspector();
});

/* ===== Home Page Right-Click Menu & Standalone Personalization Window ===== */
function closeHomeContextMenu() {
  $('#homeContextMenu').classList.add('hidden');
}

function updatePersonalizePreview() {
  const theme = state.prefs.theme;
  const bg = state.prefs.themeBackgrounds?.[theme] || {};
  const preview = $('#personalizePreview');
  const color = validColor(bg.color, '');
  const img = validImage(bg.image);
  preview.style.backgroundColor = color || '';
  preview.style.backgroundImage = img ? `url("${img}")` : '';
  preview.style.backgroundSize = img ? 'cover' : '';
  preview.style.backgroundPosition = img ? 'center' : '';
  $('#personalizeColor').value = color || '#3b6ea5';
  $('#personalizeDark').checked = !!state.prefs.dark;
  $('#personalizeTheme').innerHTML = visibleThemeTabs().map(([id, label]) => `<option value="${id}" ${id === theme ? 'selected' : ''}>${esc(label)}</option>`).join('');
}

function openPersonalizeDialog() {
  closeHomeContextMenu();
  updatePersonalizePreview();
  openDialog($('#personalizeDialog'));
}

$('#start').addEventListener('contextmenu', event => {
  event.preventDefault();
  const menu = $('#homeContextMenu');
  menu.classList.remove('hidden');
  const x = Math.min(event.clientX, window.innerWidth - 220);
  const y = Math.min(event.clientY, window.innerHeight - 170);
  menu.style.left = `${Math.max(8, x)}px`;
  menu.style.top = `${Math.max(116, y)}px`;
});

document.addEventListener('click', event => {
  if (!event.target.closest('#homeContextMenu')) closeHomeContextMenu();
});

$('#homeContextMenu').addEventListener('click', event => {
  const item = event.target.closest('[data-home-ctx]');
  if (!item) return;
  const act = item.dataset.homeCtx;
  closeHomeContextMenu();
  if (act === 'personalize') openPersonalizeDialog();
  else if (act === 'create-tile') openCreateTile();
  else if (act === 'refresh') { renderHome(); toast(tr('toastHomeRefreshed')); }
  else if (act === 'settings') openSettings('general');
});

$('#closePersonalize').onclick = () => closeDialog($('#personalizeDialog'));
$('#personalizeTheme').onchange = event => { selectTheme(event.target.value); updatePersonalizePreview(); };
$('#personalizeDark').onchange = event => { persistPrefs({ dark: event.target.checked }); updatePersonalizePreview(); };
$('#personalizeColor').oninput = event => {
  const theme = state.prefs.theme;
  const cur = state.prefs.themeBackgrounds?.[theme] || {};
  saveThemeBackground(theme, { ...cur, color: event.target.value, image: '' });
  updatePersonalizePreview();
};
$('#personalizeDialog').addEventListener('click', event => {
  const sw = event.target.closest('[data-swatch]');
  if (!sw) return;
  const theme = state.prefs.theme;
  const cur = state.prefs.themeBackgrounds?.[theme] || {};
  saveThemeBackground(theme, { ...cur, color: sw.dataset.swatch, image: '' });
  updatePersonalizePreview();
});
$('#personalizeImageBtn').onclick = () => {
  pendingAppearanceUpload = { key: state.prefs.theme, kind: 'themeBackgroundImage' };
  $('#appearanceFile').click();
};
$('#personalizeResetBtn').onclick = () => {
  saveThemeBackground(state.prefs.theme, null);
  updatePersonalizePreview();
  toast(tr('toastWallpaperReset'));
};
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
    const presetMap = { small: { w: 1, h: 1, preset: 'small' }, medium: { w: 2, h: 2, preset: 'medium' }, large: { w: 4, h: 2, preset: 'large' }, huge: { w: 4, h: 4, preset: 'huge' } };
    const chosen = presetMap[size.value] || presetMap.medium;
    const tileSizes = { ...(state.prefs.tileSizes || {}) };
    const themeSizes = { ...(tileSizes[shortcutTheme] || {}) };
    themeSizes[size.dataset.tileSize] = chosen;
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
  const tileShapeSel = event.target.closest('[data-tile-shape-select]');
  if (tileShapeSel) { saveTileAppearance(tileShapeSel.dataset.tileShapeSelect, { tileShape: tileShapeSel.value }); return; }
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
  if (file.size > 12 * 1024 * 1024) { toast(tr('toastFileTooLarge')); return; }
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
      if ($('#personalizeDialog')?.open) updatePersonalizePreview();
      toast(tr('toastWallpaperUpdated'));
    } else {
      saveTileAppearance(pending.key, { [pending.kind]: data });
      toast(pending.kind === 'iconImage' ? 'Иконка обновлена' : 'Фон плитки обновлён');
    }
  } catch { toast(tr('toastImageError')); }
});

$('#language').onchange = event => persistPrefs({ lang: event.target.value });
$('#classicBannerSelect').onchange = event => persistPrefs({ classicBanner: event.target.value });
$('#md3PaletteChoices').addEventListener('click', event => {
  const btn = event.target.closest('[data-md3-palette]');
  if (btn) persistPrefs({ md3Palette: btn.dataset.md3Palette });
});
$('#ios26IconChoices').addEventListener('click', event => {
  const btn = event.target.closest('[data-ios26-mode]');
  if (btn) persistPrefs({ ios26IconMode: btn.dataset.ios26Mode });
});
$('#ios26TintColor').addEventListener('input', event => {
  persistPrefs({ ios26IconMode: 'tinted', ios26IconTint: event.target.value });
});
$('#ios26TintSwatches').addEventListener('click', event => {
  const sw = event.target.closest('[data-tint]');
  if (sw) persistPrefs({ ios26IconMode: 'tinted', ios26IconTint: sw.dataset.tint });
});
$('#ios26SearchPill').addEventListener('click', () => { $('#address')?.focus(); $('#address')?.select(); });
$('#ios26Widgets').addEventListener('click', event => {
  if (event.target.closest('[data-focus-address]')) { $('#address')?.focus(); $('#address')?.select(); return; }
  if (event.target.closest('[data-open-os-menu]')) { toggleThemeMenu(); return; }
});
$('#osTaskbar').addEventListener('click', event => {
  if (event.target.closest('[data-open-os-menu]')) { toggleThemeMenu(); return; }
  if (event.target.closest('[data-open-os-settings]')) { openSettings(); return; }
  if (event.target.closest('[data-focus-address]')) { $('#address')?.focus(); $('#address')?.select(); }
});
$('#darkMode').onchange = event => persistPrefs({ dark: event.target.checked });
$('#engine').onchange = event => persistPrefs({ engine: event.target.value });
$('#homePage').onchange = event => persistPrefs({ home: event.target.value.trim() || 'teos://home' });
$('#restore').onchange = event => persistPrefs({ restore: event.target.checked });
$('#blockAds').onchange = event => persistPrefs({ blockAds: event.target.checked });
$('#clearHistory').onclick = () => { send('clear-history'); toast(tr('toastHistoryCleared')); };
$('#clearData').onclick = () => { send('clear-history'); toast(tr('toastHistoryCleared')); };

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
    toast(tr('toastBookmarksImported'));
    queueAccountSync();
  } catch { toast(tr('toastBadJson')); }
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

/* ===== TeOS 0.9 Dev Preview 1 Fun Features & Easter Eggs ===== */
function launchConfetti(count = 70) {
  const canvas = $('#confettiCanvas');
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.classList.remove('hidden');
  const ctx = canvas.getContext('2d');
  const colors = ['#ff6b9d', '#7c5cff', '#00c2ff', '#ffd166', '#4cd964', '#ff9dff'];
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 4.5,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.22,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.rot += p.vr;
      if (p.y < canvas.height + 30) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (alive && ++frame < 190) requestAnimationFrame(step);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.classList.add('hidden'); }
  }
  requestAnimationFrame(step);
}

$('#randomThemeBtn').onclick = () => {
  const pool = ALL_THEMES.filter(t => t !== state.prefs.theme && (!isLegacy() || t !== 'windows8-reborn'));
  const next = pool[Math.floor(Math.random() * pool.length)];
  const info = styleData.find(s => s.id === next);
  const shownName = isLegacy() && next === 'windows8' ? 'Metro' : isLegacy() && next === 'blend' ? 'Mix Design' : (info?.name || next);
  selectTheme(next);
  toast(tr('toastRandomTheme', { name: shownName }));
};

$('#settingsCredits').addEventListener('click', event => {
  const link = event.target.closest('[data-open-url]');
  if (link) {
    closeDialog($('#settingsDialog'));
    send('navigate', link.dataset.openUrl);
  }
});

$('#violaCard').onclick = () => {
  launchConfetti(45);
  toast(tr('toastViolaExists'));
};

let aboutTapCount = 0;
let aboutTapTimer = null;
$('#aboutMark').onclick = () => {
  aboutTapCount += 1;
  clearTimeout(aboutTapTimer);
  aboutTapTimer = setTimeout(() => { aboutTapCount = 0; }, 1600);
  if (aboutTapCount >= 5) {
    aboutTapCount = 0;
    const msg = isLegacy() ? "linOS will NOT comeback we're evoled" : 'TeOS Browser X RELEASE!!!';
    $('#insiderBadge').textContent = msg;
    $('#insiderBadge').hidden = false;
    launchConfetti(90);
    toast(msg);
  }
};

let crashTimers = [];
function clearCrashTimers() { crashTimers.forEach(t => clearTimeout(t)); crashTimers = []; }

function dismissCrashOverlay() {
  clearCrashTimers();
  const overlay = $('#crashOverlay');
  if (overlay.classList.contains('hidden')) return;
  overlay.classList.add('hidden');
  overlay.className = 'crash-overlay hidden';
  overlay.innerHTML = '';
  send('set-fullscreen', false);
  syncOverlayState();
  toast(tr('toastPrankRecovered'));
}

function showFakeCrashScreen(kind) {
  const overlay = $('#crashOverlay');
  const mode = kind || (state.platform === 'win32' ? 'bsod' : state.platform === 'linux' ? 'linux' : 'macos');
  closeDialog($('#settingsDialog'));
  closeThemeMenu(false);
  closePanel(false);
  send('set-fullscreen', true);
  overlay.classList.remove('hidden');
  syncOverlayState();

  if (mode === 'bsod') {
    overlay.className = 'crash-overlay crash-bsod';
    overlay.innerHTML = `
      <div class="bsod-wrap">
        <div class="bsod-sad">:(</div>
        <p class="bsod-text">Your PC ran into a problem and needs to restart. We're just collecting some error info, and then we'll restart for you.</p>
        <p class="bsod-progress"><span id="bsodPct">0</span>% complete</p>
        <div class="bsod-meta">
          <div class="bsod-qr">■□■<br>□■□<br>■□■</div>
          <div>
            <p>For more information about this issue and possible fixes, visit https://teos.local/stopcode</p>
            <p>Stop code: <b>TEOS_DELETED_SYSTEM32</b></p>
            <p>What failed: ntoskrnl.teos.sys</p>
          </div>
        </div>
        <div class="crash-exit-hint">${esc(tr('panicExitHint'))}</div>
      </div>`;
    let pct = 0;
    const tick = () => {
      pct = Math.min(100, pct + Math.floor(7 + Math.random() * 14));
      const el = $('#bsodPct');
      if (el) el.textContent = String(pct);
      if (pct < 100 && !overlay.classList.contains('hidden')) crashTimers.push(setTimeout(tick, 320));
    };
    crashTimers.push(setTimeout(tick, 300));
  } else if (mode === 'linux') {
    overlay.className = 'crash-overlay crash-linux';
    overlay.innerHTML = `
      <pre class="linux-panic-log">[    0.420137] teos-vfs: rm -rf /boot / executed by TeOS Browser 0.9 Dev Preview 1
[    0.612804] EXT4-fs error (device nvme0n1p2): ext4_lookup: deleted inode referenced: 2
[    0.785412] VFS: Unable to mount root fs on unknown-block(259,2)
[    0.900000] Kernel panic - not syncing: Attempted to kill init! exitcode=0x0000teos
[    0.900004] CPU: 0 PID: 1 Comm: systemd Not tainted 6.12.0-teos #1
[    0.900009] Call Trace:
[    0.900012]  &lt;TASK&gt;
[    0.900015]  dump_stack_lvl+0x48/0x70
[    0.900019]  panic+0x334/0x390
[    0.900022]  teos_prank_handler+0x42/0x42
[    0.900026]  &lt;/TASK&gt;
[    0.900031] ---[ end Kernel panic - not syncing: Attempted to kill init! ]--- <span class="linux-cursor">█</span></pre>
      <div class="crash-exit-hint">${esc(tr('panicExitHint'))}</div>`;
  } else {
    overlay.className = 'crash-overlay crash-macos';
    overlay.innerHTML = `
      <pre class="macos-panic-trace">panic(cpu 0 caller 0xffffff8000teos): "User deleted /System inside TeOS Browser 0.9 Dev Preview 1"
Debugger message: panic
OS version: TeOS Darwin 27.3.0
Kernel version: Darwin Kernel Version 27.3.0: TEOS_DEV_PREVIEW_1; root:xnu-teos/RELEASE_ARM64
Process name corresponding to current thread: TeOS Browser
System uptime in nanoseconds: 900000000000</pre>
      <div class="macos-panic-center">
        <div class="macos-power-icon">⏻</div>
        <p>You need to restart your computer. Hold down the Power button for several seconds or press the Restart button.</p>
        <p>Необходимо перезагрузить компьютер. Нажмите и удерживайте кнопку питания в течение нескольких секунд или нажмите кнопку перезагрузки.</p>
        <p>コンピュータを再起動する必要があります。パワーボタンを数秒間押し続けるか、リセットボタンを押してください。</p>
        <p>您需要重新启动电脑。请按住电源按钮几秒钟，或按重新启动按钮。</p>
        <p>Veuillez redémarrer votre ordinateur. Maintenez la touche de démarrage enfoncée pendant plusieurs secondes.</p>
      </div>
      <div class="crash-exit-hint">${esc(tr('panicExitHint'))}</div>`;
  }
}

function triggerDeleteSystemPrank(forcedKind = '') {
  clearCrashTimers();
  closeDialog($('#settingsDialog'));
  closeThemeMenu(false);
  closePanel(false);
  const overlay = $('#crashOverlay');
  const isWin = forcedKind === 'bsod' || (!forcedKind && state.platform === 'win32');
  const isLin = forcedKind === 'linux' || (!forcedKind && state.platform === 'linux');
  const steps = isWin
    ? ['C:\\Windows\\System32\\hal.dll', 'C:\\Windows\\System32\\ntoskrnl.exe', 'C:\\Windows\\System32\\winload.efi']
    : isLin
      ? ['/boot/vmlinuz-teos', '/etc/fstab', '/sbin/init']
      : ['/System/Library/CoreServices/Finder.app', '/System/Library/Kernels/kernel', '/System/Library/Extensions/APFS.kext'];
  overlay.className = 'crash-overlay crash-deleting';
  overlay.classList.remove('hidden');
  syncOverlayState();
  overlay.innerHTML = `
    <div class="deleting-box">
      <div class="deleting-title">⚠ ${esc(isWin ? 'Deleting C:\\Windows\\System32…' : isLin ? 'Deleting /boot & /…' : 'Deleting /System…')}</div>
      <div class="deleting-path" id="deletingPath">${esc(steps[0])}</div>
      <div class="deleting-bar"><div class="deleting-fill" id="deletingFill"></div></div>
    </div>`;
  requestAnimationFrame(() => { const fill = $('#deletingFill'); if (fill) fill.style.width = '100%'; });
  crashTimers.push(setTimeout(() => { const p = $('#deletingPath'); if (p) p.textContent = steps[1]; }, 650));
  crashTimers.push(setTimeout(() => { const p = $('#deletingPath'); if (p) p.textContent = steps[2]; }, 1350));
  crashTimers.push(setTimeout(() => showFakeCrashScreen(forcedKind), 2050));
}

$('#crashOverlay').onclick = () => {
  if (!$('#crashOverlay').classList.contains('crash-deleting')) dismissCrashOverlay();
};

$('#adminPanelBtn').onclick = () => send('admin-panel');
$('#deleteSystemBtn').onclick = () => triggerDeleteSystemPrank();
$('#downloadRamBtn').onclick = () => {
  toast(tr('toastRamStart'));
  setTimeout(() => { launchConfetti(60); toast(tr('toastRamDone')); }, 1600);
};
$('#crtToggleBtn').onclick = () => {
  const on = document.body.classList.toggle('crt-mode');
  toast(tr(on ? 'toastCrtOn' : 'toastCrtOff'));
};
$('#gravityToggleBtn').onclick = () => {
  const on = document.body.classList.toggle('zero-g');
  toast(tr(on ? 'toastGravityOn' : 'toastGravityOff'));
};

/* ===== Downloads Popover Events ===== */
$('#downloadsPopover').addEventListener('click', event => {
  if (event.target.closest('#closeDownloadsPop')) { closeDownloadsPopover(); return; }
  const file = event.target.closest('[data-file]');
  if (file) { send('open-file', { path: file.dataset.file }); closeDownloadsPopover(); }
});
document.addEventListener('click', event => {
  const pop = $('#downloadsPopover');
  if (pop.classList.contains('hidden')) return;
  if (!event.target.closest('#downloadsPopover') && !event.target.closest('#downloadsButton')) {
    closeDownloadsPopover();
  }
});

/* ===== Real Admin Panel (Password: TeOSBrowserPreview) ===== */
let realAdminUnlocked = false;
let adminStatsTimer = null;

function stopAdminStatsPoll() {
  if (adminStatsTimer) { clearInterval(adminStatsTimer); adminStatsTimer = null; }
}

function startAdminStatsPoll() {
  stopAdminStatsPoll();
  send('get-system-stats');
  adminStatsTimer = setInterval(() => {
    if ($('#realAdminDialog').open && realAdminUnlocked) send('get-system-stats');
    else stopAdminStatsPoll();
  }, 2000);
}

function openRealAdminPanel() {
  closeDialog($('#settingsDialog'));
  $('#adminPasswordError').textContent = '';
  $('#adminPasswordInput').value = '';
  $('#adminLockView').hidden = realAdminUnlocked;
  $('#adminUnlockedView').hidden = !realAdminUnlocked;
  $('#spoofPlatformSelect').value = state.spoofPlatform || '';
  if ($('#spoofVersionSelect')) $('#spoofVersionSelect').value = state.spoofVersion || '';
  openDialog($('#realAdminDialog'));
  if (realAdminUnlocked) startAdminStatsPoll();
  else $('#adminPasswordInput').focus();
}

$('#realAdminBtn').onclick = openRealAdminPanel;
$('#closeRealAdmin').onclick = () => { stopAdminStatsPoll(); closeDialog($('#realAdminDialog')); };
$('#cancelRealAdmin').onclick = () => { stopAdminStatsPoll(); closeDialog($('#realAdminDialog')); };
$('#realAdminDialog').addEventListener('close', stopAdminStatsPoll);
$('#submitRealAdmin').onclick = () => {
  const pw = $('#adminPasswordInput').value;
  if (!pw) { $('#adminPasswordError').textContent = tr('adminEnterPwErr'); return; }
  send('verify-admin-password', { password: pw });
};
$('#adminPasswordInput').addEventListener('keydown', event => { if (event.key === 'Enter') $('#submitRealAdmin').click(); });
$('#refreshStatsBtn').onclick = () => send('get-system-stats');
$('#spoofPlatformSelect').onchange = event => {
  send('set-spoof-platform', event.target.value);
  toast(event.target.value ? tr('adminSpoofOn', { os: event.target.value }) : tr('adminSpoofOff'));
};
$('#spoofVersionSelect').onchange = event => {
  send('set-spoof-version', event.target.value);
  toast(event.target.value ? tr('adminSpoofVerOn', { ver: event.target.value }) : tr('adminSpoofVerOff'));
};

$('#checkUpdatesBtn').onclick = async () => {
  const btn = $('#checkUpdatesBtn');
  const box = $('#updateStatusBox');
  if (!btn || !box) return;
  if (isLegacy()) {
    box.hidden = false;
    box.className = 'update-status-box error';
    box.innerHTML = `<b data-no-legacy-replace="true">${esc(tr('updateLegacyMsg'))}</b><p data-no-legacy-replace="true">linOS-Browser 1.0-Release · One System. Every Era</p>`;
    return;
  }
  btn.disabled = true;
  btn.textContent = tr('checkingUpdatesBtn');
  box.hidden = false;
  box.className = 'update-status-box checking';
  box.innerHTML = `<span>${esc(tr('checkingUpdatesMsg'))}</span>`;
  try {
    const res = await window.lin?.checkUpdates?.();
    if (!res || !res.ok) {
      box.className = 'update-status-box error';
      box.innerHTML = `<b>${esc(tr('updateErrTitle'))}</b><p>${esc(res?.error || tr('updateErrNet'))}</p>`;
    } else if (res.status === 'outdated') {
      box.className = 'update-status-box outdated';
      const logHtml = esc(res.changelog || '').replace(/\n/g, '<br>');
      box.innerHTML = `
        <b>${esc(tr('updateOutdatedTitle'))}</b>
        <p>${esc(tr('updateVersionDiff', { cur: res.currentDisplay, latest: res.latestName }))}</p>
        <p class="update-changelog-title">${esc(tr('updateChangelogTitle'))}</p>
        <div class="update-changelog">${logHtml}</div>
        <button type="button" class="primary update-open-btn" data-update-url="${esc(res.url)}">${esc(tr('updateDownloadBtn', { tag: res.latestTag }))}</button>`;
    } else if (res.status === 'ahead') {
      box.className = 'update-status-box ahead';
      box.innerHTML = `
        <b>${esc(tr('updateAheadTitle'))}</b>
        <p>${esc(tr('updateAheadSub', { cur: res.currentDisplay, semver: res.currentSemver, tag: res.latestTag }))}</p>`;
    } else {
      box.className = 'update-status-box latest';
      box.innerHTML = `
        <b>${esc(tr('updateLatestTitle'))}</b>
        <p>${esc(tr('updateLatestSub', { cur: res.currentDisplay, tag: res.latestTag }))}</p>`;
    }
  } catch {
    box.className = 'update-status-box error';
    box.innerHTML = `<b>${esc(tr('updateErrTitle'))}</b>`;
  } finally {
    btn.disabled = false;
    btn.textContent = tr('checkUpdatesBtn');
  }
};
$('#updateStatusBox').addEventListener('click', event => {
  const openBtn = event.target.closest('[data-update-url]');
  if (openBtn) {
    closeDialog($('#settingsDialog'));
    send('navigate', openBtn.dataset.updateUrl);
  }
});

if (window.lin.onAdminUnlock) {
  window.lin.onAdminUnlock(res => {
    if (!res?.ok) {
      $('#adminPasswordError').textContent = tr('adminWrongPwErr');
      $('#adminPasswordInput').value = '';
      $('#adminPasswordInput').focus();
      return;
    }
    realAdminUnlocked = true;
    $('#adminPasswordError').textContent = '';
    $('#adminPasswordInput').value = '';
    $('#adminLockView').hidden = true;
    $('#adminUnlockedView').hidden = false;
    $('#spoofPlatformSelect').value = state.spoofPlatform || '';
  if ($('#spoofVersionSelect')) $('#spoofVersionSelect').value = state.spoofVersion || '';
    startAdminStatsPoll();
  });
}

if (window.lin.onSystemStats) {
  window.lin.onSystemStats(stats => {
    if (!stats) return;
    $('#adminRamValue').textContent = `${stats.browserRamMB} ${tr('adminMb')}`;
    $('#adminProcsValue').textContent = String(stats.processCount);
    $('#adminCpuValue').textContent = `${stats.browserCpuPct}%`;
    const osNames = { darwin: 'macOS', win32: 'Windows', linux: 'Linux' };
    $('#adminPcSpecs').innerHTML = `
      <div><dt>${esc(tr('adminCpu'))}</dt><dd>${esc(stats.cpuModel)} (${stats.cpuCores} ${esc(tr('adminCores'))})</dd></div>
      <div><dt>${esc(tr('adminSysRam'))}</dt><dd>${esc(stats.freeMemGB)} ${esc(tr('adminGb'))} ${esc(tr('adminFree'))} / ${esc(stats.totalMemGB)} ${esc(tr('adminGb'))} ${esc(tr('adminTotal'))}</dd></div>
      <div><dt>${esc(tr('adminRealOs'))}</dt><dd>${esc(osNames[stats.realPlatform] || stats.realPlatform)} · ${esc(stats.arch)} (${esc(stats.osRelease)})</dd></div>
      <div><dt>${esc(tr('adminSpoofOs'))}</dt><dd>${esc(stats.spoofPlatform ? (osNames[stats.spoofPlatform] || stats.spoofPlatform) : tr('adminOff'))}</dd></div>
      <div><dt>${esc(tr('adminHostname'))}</dt><dd>${esc(stats.hostname)}</dd></div>
      <div><dt>${esc(tr('adminEngine'))}</dt><dd>Chromium ${esc(stats.chromeVersion)} · Electron ${esc(stats.electronVersion)}</dd></div>`;
  });
}

/* ===== What's New in X & TeOS Profile (.teosprofile) Export / Import ===== */
function renderWhatsNewThemes() {
  const chips = visibleThemeTabs();
  $('#whatsNewThemes').innerHTML = chips.map(([id, label]) => `
    <button type="button" class="whats-new-chip ${state.prefs.theme === id ? 'active' : ''}" data-wn-theme="${id}">${esc(label)}</button>`).join('');
}

function openWhatsNew() {
  closeDialog($('#settingsDialog'));
  renderWhatsNewThemes();
  openDialog($('#whatsNewDialog'));
}

function dismissWhatsNew() {
  if (!state.prefs.seenWhatsNewX) persistPrefs({ seenWhatsNewX: true });
  closeDialog($('#whatsNewDialog'));
}

$('#openWhatsNewBtn').onclick = openWhatsNew;
$('#closeWhatsNew').onclick = dismissWhatsNew;
$('#whatsNewDialog').addEventListener('cancel', () => {
  if (!state.prefs.seenWhatsNewX) persistPrefs({ seenWhatsNewX: true });
});
$('#whatsNewThemes').addEventListener('click', event => {
  const btn = event.target.closest('[data-wn-theme]');
  if (!btn) return;
  selectTheme(btn.dataset.wnTheme);
  renderWhatsNewThemes();
});

function exportTeosProfile() {
  const payload = {
    schema: 'teos-profile-v1',
    exportedFrom: 'TeOS Browser 1.0 (X)',
    exportedAt: new Date().toISOString(),
    profileName: state.profile?.name || 'Мой профиль',
    prefs: syncablePreferences(),
    bookmarks: bookmarks()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'TeOS-Browser-profile.teosprofile';
  link.click();
  URL.revokeObjectURL(link.href);
  toast(tr('toastProfileExported'));
}

const profileFileInput = document.createElement('input');
profileFileInput.type = 'file';
profileFileInput.accept = '.teosprofile,.json,application/json';
profileFileInput.id = 'profileImportFile';
profileFileInput.hidden = true;
document.body.append(profileFileInput);

profileFileInput.onchange = async () => {
  try {
    const raw = JSON.parse(await profileFileInput.files[0].text());
    if (!raw || typeof raw !== 'object' || (!raw.prefs && !Array.isArray(raw.bookmarks))) throw new Error('invalid');
    const allowedKeys = ['lang', 'engine', 'theme', 'dark', 'legacyMode', 'classicBanner', 'md3Palette', 'ios26IconMode', 'ios26IconTint', 'home', 'restore', 'tileTargets', 'tileAppearance', 'themeBackgrounds', 'tileOrder', 'tileSizes', 'folders', 'hiddenTiles', 'customTiles', 'blockAds'];
    const patch = {};
    if (raw.prefs && typeof raw.prefs === 'object') {
      for (const k of allowedKeys) {
        if (k in raw.prefs) patch[k] = raw.prefs[k];
      }
      if (patch.theme && !ALL_THEMES.includes(patch.theme)) delete patch.theme;
      if (patch.legacyMode && patch.theme === 'windows8-reborn') patch.theme = 'blend';
    }
    if (Object.keys(patch).length) persistPrefs({ ...patch, seenWhatsNewX: true });
    if (Array.isArray(raw.bookmarks)) {
      const merged = [...bookmarks(), ...raw.bookmarks.filter(p => p && /^https?:/.test(p.url) && !bookmarks().some(b => b.url === p.url))];
      writeBookmarks(merged);
    }
    renderStyles();
    renderTileControls();
    renderWallpaperControls();
    renderAbout();
    renderHome();
    toast(tr('toastProfileImported'));
    queueAccountSync();
  } catch {
    toast(tr('toastProfileBadFile'));
  }
  profileFileInput.value = '';
};

$('#exportProfileBtn').onclick = exportTeosProfile;
$('#importProfileBtn').onclick = () => profileFileInput.click();

if (window.lin.onEasterEgg) {
  window.lin.onEasterEgg(name => {
    if (name === 'credits') { openSettings('credits'); return; }
    if (name === 'about') { openSettings('about'); return; }
    if (name === 'admin') { openRealAdminPanel(); return; }
    if (name === 'legacy') { toggleLegacyMode(); return; }
    if (name === 'whats-new') { openWhatsNew(); return; }
    if (name === 'party') { launchConfetti(110); toast(tr('toastParty')); return; }
    if (name === 'barrel') {
      document.body.classList.remove('barrel-roll');
      void document.body.offsetWidth;
      document.body.classList.add('barrel-roll');
      toast(tr('toastBarrel'));
      setTimeout(() => document.body.classList.remove('barrel-roll'), 1100);
      return;
    }
    if (name === 'matrix') {
      const enabled = document.body.classList.toggle('matrix-mode');
      toast(tr(enabled ? 'toastMatrixOn' : 'toastMatrixOff'));
      return;
    }
    if (name === 'crt') { $('#crtToggleBtn').click(); return; }
    if (name === 'gravity') { $('#gravityToggleBtn').click(); return; }
    if (name === 'hack') {
      const on = !document.body.classList.contains('matrix-mode');
      document.body.classList.toggle('matrix-mode', on);
      document.body.classList.toggle('crt-mode', on);
      toast(tr(on ? 'toastMatrixOn' : 'toastMatrixOff'));
      return;
    }
    if (name === 'delete-system') { triggerDeleteSystemPrank(); return; }
    if (name === 'panic') { showFakeCrashScreen('macos'); return; }
    if (name === 'bsod') { showFakeCrashScreen('bsod'); return; }
    if (name === 'linux-panic') { showFakeCrashScreen('linux'); }
  });
}

/* ===== Standard Desktop Browser Keyboard Shortcuts ===== */
document.addEventListener('keydown', event => {
  const mod = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();

  if (event.key === 'Escape') {
    if (!$('#crashOverlay').classList.contains('hidden')) { dismissCrashOverlay(); return; }
    if (!$('#downloadsPopover').classList.contains('hidden')) { closeDownloadsPopover(); return; }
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
  if (key === 'j') { event.preventDefault(); toggleDownloadsPopover(); return; }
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

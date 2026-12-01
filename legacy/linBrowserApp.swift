import SwiftUI
import WebKit
import AppKit
import UniformTypeIdentifiers

@main
struct LinBrowserApp: App {
    @StateObject private var browser = BrowserModel()

    var body: some Scene {
        WindowGroup {
            BrowserWindow()
                .environmentObject(browser)
                .frame(minWidth: 820, minHeight: 560)
        }
        .windowStyle(.titleBar)
        .commands {
            CommandGroup(replacing: .newItem) {
                Button("Новая вкладка") { browser.newTab() }.keyboardShortcut("t", modifiers: .command)
                Button("Новое приватное окно") { browser.newPrivateTab() }.keyboardShortcut("n", modifiers: [.command, .shift])
            }
            CommandGroup(after: .newItem) {
                Button("Закрыть вкладку") { browser.closeSelectedTab() }.keyboardShortcut("w", modifiers: .command)
                Button("Перезагрузить страницу") { browser.reload() }.keyboardShortcut("r", modifiers: .command)
                Button("Домой") { browser.goHome() }.keyboardShortcut("h", modifiers: [.command, .shift])
            }
        }
    }
}

enum BrowserStyle: String, CaseIterable, Identifiable {
    case windows8 = "Windows 8"
    case ios7 = "iOS 7"
    case blend = "Смешанный"
    var id: String { rawValue }
}

struct BrowserTab: Identifiable, Equatable, Codable {
    let id: UUID
    var title: String
    var url: URL?
    var isPrivate: Bool
    var isPinned: Bool
    var group: String
    init(id: UUID = UUID(), title: String = "Новая вкладка", url: URL? = nil, isPrivate: Bool = false, isPinned: Bool = false, group: String = "") {
        self.id = id; self.title = title; self.url = url; self.isPrivate = isPrivate; self.isPinned = isPinned; self.group = group
    }
}

@MainActor final class BrowserModel: ObservableObject {
    @Published var tabs: [BrowserTab] = []
    @Published var selectedID: UUID?
    @Published var address = ""
    @Published var style: BrowserStyle = .blend
    @Published var darkMode = false
    @Published var showBookmarks = false
    @Published var showHistory = false
    @Published var showSettings = false
    @Published var showDownloads = false
    @Published var queryTabs = ""
    @Published var searchEngine = "DuckDuckGo"
    @Published var bookmarks: [SavedPage] = []
    @Published var history: [SavedPage] = []
    @Published var downloads: [DownloadItem] = []
    @Published var blockTrackers = true
    @Published var blockThirdPartyCookies = true
    @Published var restoreSession = true
    @Published var homePage = "lin://home"
    let engines: [String: String] = ["DuckDuckGo":"https://duckduckgo.com/?q=%@", "Google":"https://www.google.com/search?q=%@", "Bing":"https://www.bing.com/search?q=%@", "Yahoo":"https://search.yahoo.com/search?p=%@"]
    private var views: [UUID: BrowserWebView] = [:]
    private let defaults = UserDefaults.standard

    init() {
        if let raw = defaults.string(forKey: "style"), let value = BrowserStyle(rawValue: raw) { style = value }
        darkMode = defaults.bool(forKey: "darkMode")
        blockTrackers = defaults.object(forKey: "blockTrackers") as? Bool ?? true
        blockThirdPartyCookies = defaults.object(forKey: "blockThirdPartyCookies") as? Bool ?? true
        searchEngine = defaults.string(forKey: "searchEngine") ?? "DuckDuckGo"
        homePage = defaults.string(forKey: "homePage") ?? "lin://home"
        restoreSession = defaults.object(forKey: "restoreSession") as? Bool ?? true
        bookmarks = Self.read([SavedPage].self, key: "bookmarks") ?? []
        history = Self.read([SavedPage].self, key: "history") ?? []
        let saved = restoreSession ? (Self.read([BrowserTab].self, key: "session") ?? []) : []
        tabs = saved.isEmpty ? [BrowserTab()] : saved.map { var t = $0; t.isPrivate = false; return t }
        selectedID = tabs.first?.id
    }
    var selectedTab: BrowserTab? { tabs.first { $0.id == selectedID } }
    var selectedView: BrowserWebView? { selectedID.flatMap { views[$0] } }
    var isHome: Bool { selectedTab?.url == nil }
    var filteredTabs: [BrowserTab] { queryTabs.isEmpty ? tabs : tabs.filter { $0.title.localizedCaseInsensitiveContains(queryTabs) || ($0.url?.absoluteString.localizedCaseInsensitiveContains(queryTabs) ?? false) } }
    func view(for tab: BrowserTab) -> BrowserWebView {
        if let view = views[tab.id] { return view }
        let view = BrowserWebView(frame: .zero, configuration: WKWebViewConfiguration())
        view.browserModel = self; view.tabID = tab.id; view.allowsBackForwardNavigationGestures = true
        view.setValue(false, forKey: "drawsBackground")
        views[tab.id] = view
        if let url = tab.url { view.load(URLRequest(url: url)) }
        return view
    }
    func newTab() { let tab = BrowserTab(); tabs.append(tab); selectedID = tab.id; address = ""; saveSession() }
    func newPrivateTab() { let tab = BrowserTab(title: "Приватная вкладка", isPrivate: true); tabs.append(tab); selectedID = tab.id; address = "" }
    func select(_ tab: BrowserTab) { selectedID = tab.id; address = tab.url?.absoluteString ?? "" }
    func closeSelectedTab() { guard let id = selectedID else { return }; views[id]?.stopLoading(); views[id] = nil; tabs.removeAll { $0.id == id }; if tabs.isEmpty { newTab() } else { selectedID = tabs.last?.id; address = selectedTab?.url?.absoluteString ?? "" }; saveSession() }
    func navigate(_ raw: String) {
        guard let id = selectedID, let tabIndex = tabs.firstIndex(where: { $0.id == id }) else { return }
        let input = raw.trimmingCharacters(in: .whitespacesAndNewlines); guard !input.isEmpty else { return }
        let target: URL
        if input == "lin://home" { tabs[tabIndex].url = nil; tabs[tabIndex].title = "Новая вкладка"; views[id]?.stopLoading(); address = ""; saveSession(); return }
        if let candidate = URL(string: input), let scheme = candidate.scheme?.lowercased(), ["http", "https"].contains(scheme), candidate.host != nil { target = candidate }
        else if !input.contains(" "), input.contains("."), let candidate = URL(string: "https://" + input) { target = candidate }
        else { let pattern = engines[searchEngine] ?? engines["DuckDuckGo"]!; target = URL(string: String(format: pattern, input.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? input))! }
        address = target.absoluteString; tabs[tabIndex].url = target; tabs[tabIndex].title = target.host ?? "Загрузка…"; _ = view(for: tabs[tabIndex]).load(URLRequest(url: target)); saveSession()
    }
    func updatePage(id: UUID, title: String, url: URL?) { guard let i = tabs.firstIndex(where: { $0.id == id }) else { return }; tabs[i].title = title.isEmpty ? (url?.host ?? "Страница") : title; tabs[i].url = url; if selectedID == id { address = url?.absoluteString ?? "" }; if !tabs[i].isPrivate, let url { history.insert(SavedPage(title: tabs[i].title, url: url.absoluteString, date: Date()), at: 0); if history.count > 1000 { history.removeLast(history.count - 1000) }; save("history", history) }; saveSession() }
    func goHome() { if homePage != "lin://home" { navigate(homePage); return }; guard let tab = selectedTab, let i = tabs.firstIndex(where: {$0.id == tab.id}) else { return }; views[tab.id]?.stopLoading(); tabs[i].url = nil; tabs[i].title = "Новая вкладка"; address = ""; saveSession() }
    func reload() { selectedView?.reload() }
    func toggleBookmark() { guard let tab = selectedTab, let url = tab.url else { return }; if let i = bookmarks.firstIndex(where: {$0.url == url.absoluteString}) { bookmarks.remove(at: i) } else { bookmarks.insert(SavedPage(title: tab.title, url: url.absoluteString, date: Date()), at: 0) }; save("bookmarks", bookmarks) }
    var currentIsBookmarked: Bool { guard let url = selectedTab?.url else { return false }; return bookmarks.contains { $0.url == url.absoluteString } }
    func open(_ page: SavedPage) { navigate(page.url); showBookmarks = false; showHistory = false }
    func clearHistory() { history = []; save("history", history) }
    func addDownload(_ url: URL, filename: String) { let destination = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first!.appendingPathComponent(filename); downloads.insert(DownloadItem(name: filename, url: url.absoluteString, destination: destination.path, date: Date()), at: 0); save("downloads", downloads) }
    func saveSession() { save("session", restoreSession ? tabs.filter { !$0.isPrivate } : []); defaults.set(style.rawValue, forKey: "style"); defaults.set(darkMode, forKey: "darkMode"); defaults.set(searchEngine, forKey: "searchEngine"); defaults.set(homePage, forKey: "homePage"); defaults.set(restoreSession, forKey: "restoreSession"); defaults.set(blockTrackers, forKey: "blockTrackers"); defaults.set(blockThirdPartyCookies, forKey: "blockThirdPartyCookies") }
    func save<T: Encodable>(_ key: String, _ value: T) { if let data = try? JSONEncoder().encode(value) { defaults.set(data, forKey: key) } }
    private static func read<T: Decodable>(_ type: T.Type, key: String) -> T? { guard let data = UserDefaults.standard.data(forKey: key) else { return nil }; return try? JSONDecoder().decode(type, from: data) }
    func exportBookmarks() { let panel = NSSavePanel(); panel.nameFieldStringValue = "linBrowser-bookmarks.json"; panel.allowedContentTypes = [.json]; if panel.runModal() == .OK, let url = panel.url, let data = try? JSONEncoder().encode(bookmarks) { try? data.write(to: url) } }
    func importBookmarks() { let panel = NSOpenPanel(); panel.allowedContentTypes = [.json]; if panel.runModal() == .OK, let url = panel.url, let data = try? Data(contentsOf: url), let pages = try? JSONDecoder().decode([SavedPage].self, from: data) { bookmarks.append(contentsOf: pages.filter { page in !bookmarks.contains(where: {$0.url == page.url}) }); save("bookmarks", bookmarks) } }
}

struct SavedPage: Codable, Identifiable { var id = UUID(); var title: String; var url: String; var date: Date }
struct DownloadItem: Codable, Identifiable { var id = UUID(); var name: String; var url: String; var destination: String; var date: Date }

final class BrowserWebView: WKWebView, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    weak var browserModel: BrowserModel?; var tabID: UUID?
    override init(frame: CGRect, configuration: WKWebViewConfiguration) { super.init(frame: frame, configuration: configuration); navigationDelegate = self; uiDelegate = self }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { guard let model = browserModel, let id = tabID else { return }; model.updatePage(id: id, title: title ?? "", url: url) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { }
    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) { if !navigationResponse.canShowMIMEType { decisionHandler(.download) } else { decisionHandler(.allow) } }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) { let url = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first!.appendingPathComponent(suggestedFilename); browserModel?.addDownload(response.url ?? URL(string:"about:blank")!, filename: suggestedFilename); completionHandler(url) }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { if navigationAction.targetFrame == nil, let url = navigationAction.request.url { browserModel?.newTab(); browserModel?.navigate(url.absoluteString) }; return nil }
}

struct BrowserWindow: View {
    @EnvironmentObject var model: BrowserModel
    var body: some View {
        VStack(spacing: 0) {
            tabBar
            toolbar
            if model.showSettings { SettingsView() }
            else if model.showDownloads { DownloadsView() }
            else if model.showBookmarks { LibraryView(title: "Закладки", pages: model.bookmarks, clear: nil) }
            else if model.showHistory { LibraryView(title: "История", pages: model.history, clear: { model.clearHistory() }) }
            else if model.isHome { HomeView() }
            else if let tab = model.selectedTab { WebViewHost(webView: model.view(for: tab)).ignoresSafeArea(edges: .bottom) }
        }
        .background(palette.background).foregroundStyle(palette.text)
        .preferredColorScheme(model.darkMode ? .dark : .light)
        .onChange(of: model.style) { _ in model.saveSession() }
        .onChange(of: model.darkMode) { _ in model.saveSession() }
        .onChange(of: model.blockTrackers) { _ in model.saveSession() }
        .onChange(of: model.blockThirdPartyCookies) { _ in model.saveSession() }
        .onChange(of: model.searchEngine) { _ in model.saveSession() }
        .onChange(of: model.homePage) { _ in model.saveSession() }
        .onChange(of: model.restoreSession) { _ in model.saveSession() }
    }
    var palette: Palette { Palette(style: model.style, dark: model.darkMode) }
    var tabBar: some View {
        HStack(spacing: 6) {
            HStack(spacing: 6) { ForEach(model.filteredTabs) { tab in
                Button { model.select(tab) } label: {
                    HStack(spacing: 7) { if tab.isPinned { Image(systemName:"pin.fill").font(.system(size:9)) }; if tab.isPrivate { Image(systemName:"eye.slash").font(.system(size:10)) }; Text(tab.title).lineLimit(1).font(.system(size: 12, weight: .medium)); if model.tabs.count > 1 { Button { if model.selectedID == tab.id { model.closeSelectedTab() } else { model.selectedID = tab.id; model.closeSelectedTab() } } label: { Image(systemName:"xmark").font(.system(size:9, weight:.semibold)).padding(4).contentShape(Rectangle()) }.buttonStyle(.plain) } }
                }.buttonStyle(.plain).padding(.horizontal, 12).frame(height: 34).background(model.selectedID == tab.id ? palette.surface : palette.surface.opacity(0.45), in: RoundedRectangle(cornerRadius: model.style == .windows8 ? 2 : 9)).foregroundStyle(palette.text)
                    .contextMenu { Button(tab.isPinned ? "Открепить вкладку" : "Закрепить вкладку") { if let i = model.tabs.firstIndex(where: {$0.id == tab.id}) { model.tabs[i].isPinned.toggle(); model.saveSession() } }; Menu("Группа вкладок") { ForEach(["Работа", "Личное", "Чтение"], id:\.self) { name in Button(name) { if let i = model.tabs.firstIndex(where: {$0.id == tab.id}) { model.tabs[i].group = name } } }; Button("Без группы") { if let i = model.tabs.firstIndex(where: {$0.id == tab.id}) { model.tabs[i].group = "" } } }; Button("Закрыть вкладку") { model.selectedID = tab.id; model.closeSelectedTab() } }
            } }.frame(maxWidth:.infinity, alignment:.leading).clipped()
            Button { model.newTab() } label: { Image(systemName:"plus").font(.system(size:13, weight:.medium)).frame(width:30,height:30) }.buttonStyle(.plain).help("Новая вкладка")
            Menu { TextField("Поиск по вкладкам", text:$model.queryTabs); ForEach(model.filteredTabs) { tab in Button(tab.title) { model.select(tab); model.queryTabs = "" } } } label: { Image(systemName:"square.on.square").font(.system(size:12)).frame(width:28,height:30) }.menuStyle(.borderlessButton).frame(width:28).help("Поиск по открытым вкладкам")
        }.padding(.horizontal, 10).padding(.top, 6).padding(.bottom, 4).background(palette.chrome)
    }
    var toolbar: some View {
        HStack(spacing: 8) {
            ToolButton(icon:"chevron.left", help:"Назад") { model.selectedView?.goBack() }.disabled(!(model.selectedView?.canGoBack ?? false))
            ToolButton(icon:"chevron.right", help:"Вперёд") { model.selectedView?.goForward() }.disabled(!(model.selectedView?.canGoForward ?? false))
            ToolButton(icon:"arrow.clockwise", help:"Обновить") { model.reload() }
            ToolButton(icon:"house", help:"Домой") { model.goHome() }
            HStack(spacing:8) { Image(systemName: model.selectedTab?.isPrivate == true ? "eye.slash" : "lock.shield").foregroundStyle(palette.accent); TextField("Введите адрес или поисковый запрос", text:$model.address).textFieldStyle(.plain).font(.system(size:13)).onSubmit { model.navigate(model.address) }; if !model.address.isEmpty { Button { model.address = "" } label: { Image(systemName:"xmark.circle.fill").foregroundStyle(.secondary) }.buttonStyle(.plain) }; Button { model.toggleBookmark() } label: { Image(systemName: model.currentIsBookmarked ? "bookmark.fill" : "bookmark").foregroundStyle(model.currentIsBookmarked ? palette.accent : palette.muted) }.buttonStyle(.plain).help("Добавить закладку") }.padding(.horizontal,11).frame(height:34).background(palette.surface, in: RoundedRectangle(cornerRadius: model.style == .windows8 ? 2 : 10)).overlay(RoundedRectangle(cornerRadius: model.style == .windows8 ? 2 : 10).stroke(palette.border, lineWidth:1))
            ToolButton(icon:"bookmark", help:"Закладки") { model.showBookmarks.toggle(); model.showHistory = false }
            ToolButton(icon:"clock", help:"История") { model.showHistory.toggle(); model.showBookmarks = false }
            Menu { Button("Новая вкладка") { model.newTab() }; Button("Приватная вкладка") { model.newPrivateTab() }; Divider(); Button("Загрузки") { model.showDownloads = true; model.showSettings = false }; Button("Настройки") { model.showSettings = true }; Button("Очистить историю") { model.clearHistory() }; Divider(); Button(model.darkMode ? "Светлая тема" : "Тёмная тема") { model.darkMode.toggle() } } label: { Image(systemName:"ellipsis").frame(width:30,height:30) }.menuStyle(.borderlessButton).frame(width:32)
        }.padding(.horizontal,12).padding(.vertical,8).background(palette.chrome).overlay(alignment:.bottom) { Rectangle().fill(palette.border).frame(height:1) }
    }
}

struct WebViewHost: NSViewRepresentable { let webView: BrowserWebView; func makeNSView(context: Context) -> WKWebView { webView }; func updateNSView(_ nsView: WKWebView, context: Context) {} }
struct ToolButton: View { let icon:String; let help:String; var action:()->Void; var body: some View { Button(action:action) { Image(systemName:icon).font(.system(size:13,weight:.medium)).frame(width:30,height:30).contentShape(Rectangle()) }.buttonStyle(.plain).help(help) } }

struct HomeView: View {
    @EnvironmentObject var model: BrowserModel
    let shortcuts: [(String,String,String)] = [("Важное", "sparkles", "#1D8CFF"),("Работа", "briefcase.fill", "#7856E8"),("Чтение", "book.fill", "#12A67A"),("Открыть URL", "arrow.up.right", "#EB8C2D")]
    var body: some View {
        ScrollView { VStack(alignment:.leading,spacing:28) {
            HStack { VStack(alignment:.leading,spacing:6) { Text(Date.now.formatted(.dateTime.weekday(.wide).day().month(.wide))).font(.system(size:13,weight:.medium)).foregroundStyle(.secondary); Text("Добро пожаловать в linBrowser").font(.system(size:28,weight:.semibold,design:.rounded)); Text("Ваше пространство для интернета.").font(.system(size:14)).foregroundStyle(.secondary) }; Spacer(); Image(systemName:"safari.fill").font(.system(size:45,weight:.light)).foregroundStyle(Palette(style:model.style,dark:model.darkMode).accent.opacity(0.7)) }
            HStack(spacing:12) { ForEach(shortcuts, id:\.0) { item in Button { if item.0 == "Открыть URL" { model.address="https://" } else { model.navigate(item.0 == "Важное" ? "https://duckduckgo.com" : "https://duckduckgo.com/?q="+item.0) } } label:{ VStack(alignment:.leading,spacing:18){ Image(systemName:item.1).font(.system(size:18)).foregroundStyle(Color(hex:item.2)); Text(item.0).font(.system(size:12,weight:.medium)).foregroundStyle(Palette(style:model.style,dark:model.darkMode).text) }.frame(maxWidth:.infinity,alignment:.leading).padding(16).background(Palette(style:model.style,dark:model.darkMode).surface,in:RoundedRectangle(cornerRadius:model.style == .windows8 ? 2 : 14)) }.buttonStyle(.plain) } }
            HStack(alignment:.top,spacing:28) { VStack(alignment:.leading,spacing:12){ HStack { Text("Часто посещаемые").font(.system(size:16,weight:.semibold)); Spacer(); Button("Очистить") { model.clearHistory() }.font(.system(size:11)).buttonStyle(.plain).foregroundStyle(.secondary) }; ForEach(Array(model.history.prefix(5))) { page in PageRow(page:page) { model.open(page) } } }.frame(maxWidth:.infinity,alignment:.leading); VStack(alignment:.leading,spacing:12){ Text("Закладки").font(.system(size:16,weight:.semibold)); ForEach(Array(model.bookmarks.prefix(5))) { page in PageRow(page:page) { model.open(page) } }; if model.bookmarks.isEmpty { Text("Закладки появятся здесь").font(.system(size:12)).foregroundStyle(.secondary).padding(.vertical,8) } }.frame(maxWidth:.infinity,alignment:.leading) }
        }.padding(34).frame(maxWidth:900,alignment:.leading).frame(maxWidth:.infinity,alignment:.top) }
    }
}
struct PageRow: View { let page:SavedPage; var action:()->Void; var body:some View { Button(action:action){ HStack(spacing:10){ Image(systemName:"globe").foregroundStyle(.secondary).frame(width:20); VStack(alignment:.leading,spacing:2){ Text(page.title).font(.system(size:12,weight:.medium)).lineLimit(1); Text(page.url).font(.system(size:10)).foregroundStyle(.secondary).lineLimit(1) }; Spacer(); Image(systemName:"arrow.up.right").font(.system(size:9)).foregroundStyle(.tertiary) }.padding(.vertical,7).contentShape(Rectangle()) }.buttonStyle(.plain) } }
struct LibraryView: View { @EnvironmentObject var model:BrowserModel; let title:String; let pages:[SavedPage]; let clear:(()->Void)?; @State private var search=""; var filtered:[SavedPage]{search.isEmpty ? pages : pages.filter{$0.title.localizedCaseInsensitiveContains(search) || $0.url.localizedCaseInsensitiveContains(search)}}; var body:some View { VStack(alignment:.leading,spacing:16){ HStack{ Text(title).font(.system(size:20,weight:.semibold)); Spacer(); if let clear { Button("Очистить") { clear() }.buttonStyle(.plain).foregroundStyle(.secondary) }; Button { model.showBookmarks=false; model.showHistory=false } label:{ Image(systemName:"xmark").padding(6) }.buttonStyle(.plain) }; TextField("Поиск",text:$search).textFieldStyle(.roundedBorder); ScrollView{ LazyVStack(spacing:1){ ForEach(filtered){ page in Button{model.open(page)}label:{ PageRow(page:page){}.padding(.horizontal,8) }.buttonStyle(.plain).contextMenu { Button("Открыть") { model.open(page) }; if title == "Закладки" { Button("Удалить закладку", role:.destructive) { model.bookmarks.removeAll{$0.id == page.id}; model.save("bookmarks", model.bookmarks) } } } } } }; if pages.isEmpty { Text("Здесь пока пусто").foregroundStyle(.secondary).frame(maxWidth:.infinity,maxHeight:.infinity) } }.padding(24).frame(maxWidth:700,maxHeight:.infinity,alignment:.topLeading).frame(maxWidth:.infinity) } }
struct DownloadsView: View { @EnvironmentObject var model:BrowserModel; var body:some View { VStack(alignment:.leading,spacing:16){ HStack{Text("Загрузки").font(.system(size:20,weight:.semibold));Spacer();Button("Готово"){model.showDownloads=false}.buttonStyle(.plain)}; ForEach(model.downloads){ item in HStack{Image(systemName:"arrow.down.circle").foregroundStyle(.blue);VStack(alignment:.leading){Text(item.name);Text(item.destination).font(.system(size:10)).foregroundStyle(.secondary)};Spacer();Button("Показать в Finder"){NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath:item.destination)])}.buttonStyle(.plain)}.padding(.vertical,8)};Spacer()}.padding(24).frame(maxWidth:700).frame(maxWidth:.infinity) } }

struct SettingsView: View {
    @EnvironmentObject var model:BrowserModel
    var body: some View {
        VStack(alignment:.leading,spacing:0) {
            HStack { VStack(alignment:.leading,spacing:4){Text("Настройки").font(.system(size:23,weight:.semibold));Text("Персонализируйте linBrowser").font(.system(size:12)).foregroundStyle(.secondary)};Spacer(); Button { model.showSettings=false } label:{Image(systemName:"xmark").padding(7)}.buttonStyle(.plain) }.padding(.bottom,20)
            Form {
                Section("Внешний вид") { Picker("Стиль интерфейса",selection:$model.style){ForEach(BrowserStyle.allCases){Text($0.rawValue).tag($0)}}.pickerStyle(.segmented); Toggle("Тёмная тема",isOn:$model.darkMode) }
                Section("Поиск и запуск") { Picker("Поисковая система",selection:$model.searchEngine){ForEach(model.engines.keys.sorted(),id:\.self){Text($0)}}; TextField("Домашняя страница",text:$model.homePage); Toggle("Восстанавливать вкладки при запуске",isOn:$model.restoreSession) }
                Section("Конфиденциальность") { Text("История, закладки и список загрузок хранятся только на этом Mac. Приватные вкладки не добавляются в историю и не восстанавливаются после перезапуска.").font(.system(size:12)); Button("Очистить историю посещений",role:.destructive){model.clearHistory()} }
                Section("Закладки") { HStack{Button("Импортировать JSON…"){model.importBookmarks()};Button("Экспортировать JSON…"){model.exportBookmarks()}} }
            }.formStyle(.grouped)
            HStack { Spacer(); Text("linBrowser · macOS · на базе WebKit").font(.system(size:10)).foregroundStyle(.tertiary) }.padding(.top,10)
        }.padding(24).background(Palette(style:model.style,dark:model.darkMode).background)
    }
}

struct Palette {
    let style:BrowserStyle; let dark:Bool
    var background:Color { dark ? Color(hex:"17191D") : Color(hex:"F5F7FA") }
    var chrome:Color { dark ? Color(hex:"202329") : Color(hex:"EAF0F5") }
    var surface:Color { dark ? Color(hex:"292D35") : Color.white }
    var text:Color { dark ? Color(hex:"F0F2F5") : Color(hex:"17202A") }
    var muted:Color { dark ? Color(hex:"A7AFBB") : Color(hex:"6C7887") }
    var border:Color { dark ? Color.white.opacity(0.08) : Color(hex:"D6DEE7") }
    var accent:Color { style == .windows8 ? Color(hex:"0078D7") : style == .ios7 ? Color(hex:"1685E5") : Color(hex:"2677D8") }
}
extension Color {
    init(hex:String) { let s=hex.trimmingCharacters(in:CharacterSet.alphanumerics.inverted); var n:UInt64=0; Scanner(string:s).scanHexInt64(&n); self.init(.sRGB,red:Double((n>>16)&255)/255,green:Double((n>>8)&255)/255,blue:Double(n&255)/255,opacity:1) }
}

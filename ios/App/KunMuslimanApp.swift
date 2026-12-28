import SwiftUI
import WebKit
import UIKit
import WidgetKit
import UserNotifications
import AVFoundation
import GoogleSignIn

@main struct KunMuslimanApp: App {
    @StateObject private var model = AppModel()
    init() {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-kun-offline-test"),
           ProcessInfo.processInfo.environment["KUN_RESET_OFFLINE_PAGE"] == "1" {
            // Seed the persistent preference, not the higher-priority argument domain.
            UserDefaults.standard.set(1, forKey: "kunNativeOfflinePage")
        }
        #endif
    }
    var body: some Scene { WindowGroup { RootView(model: model).onOpenURL { _ = GIDSignIn.sharedInstance.handle($0) } } }
}

@MainActor final class AppModel: ObservableObject {
    @Published var snapshot = PrayerStore.read()
    @Published var showTools = false
    @Published var showOffline = false
    @Published var failed = false
    @Published var googleAlert = false
    @Published var nativeAuthMessage = ""
    @Published var notifyMessage = ""
    @Published var lead = UserDefaults.standard.integer(forKey: "kunLead")
    @Published var reminders = UserDefaults.standard.bool(forKey: "kunNativeReminders")
    var reload: (() -> Void)?
    private var revision = 0
    private var reminderTask: Task<Void, Never>?
    init() { try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default) }
    func receive(_ value: PrayerSnapshot?) {
        guard value != snapshot else { return }
        snapshot = value
        if let value { PrayerStore.save(value) } else { PrayerStore.clear() }
        WidgetCenter.shared.reloadAllTimelines()
        refreshReminders()
    }
    func enable(_ on: Bool) async {
        let center = UNUserNotificationCenter.current()
        if on {
            do { let granted = try await center.requestAuthorization(options: [.alert, .sound, .badge]); reminders = granted
                if !granted { notifyMessage = "Уведомления отключены в настройках iPhone." }
            } catch { reminders = false; notifyMessage = "Не удалось включить уведомления." }
        } else { reminders = false }
        UserDefaults.standard.set(reminders, forKey: "kunNativeReminders")
        refreshReminders()
    }
    func setLead(_ value: Int) { lead = value == 5 ? 5 : 0; UserDefaults.standard.set(lead, forKey: "kunLead"); refreshReminders() }
    func refreshReminders() {
        revision += 1
        let token = revision
        reminderTask?.cancel()
        reminderTask = Task { [weak self] in
            guard let self else { return }
            let center = UNUserNotificationCenter.current()
            let pending = await center.pendingNotificationRequests()
            guard !Task.isCancelled, token == self.revision else { return }
            center.removePendingNotificationRequests(withIdentifiers: pending.map(\.identifier).filter { $0.hasPrefix("kun.prayer.") })
            guard self.reminders, let schedule = self.snapshot?.checked() else { return }
            for event in schedule.upcoming(after: Date(), lead: self.lead) {
                guard !Task.isCancelled, token == self.revision else { return }
                let content = UNMutableNotificationContent()
                content.title = self.lead == 5 ? "До намаза 5 минут" : "Время намаза"
                content.body = "\(event.name) · \(event.time) · \(schedule.location)"
                content.sound = .default
                let fire = event.date.addingTimeInterval(-Double(self.lead * 60))
                let delta = fire.timeIntervalSinceNow
                guard delta > 0 else { continue }
                let req = UNNotificationRequest(identifier: "kun.prayer.\(event.id)", content: content, trigger: UNTimeIntervalNotificationTrigger(timeInterval: max(1, delta), repeats: false))
                do { try await center.add(req) } catch { self.notifyMessage = "Не удалось сохранить часть напоминаний." }
            }
        }
    }
}

struct RootView: View {
    @ObservedObject var model: AppModel
    var body: some View {
        ZStack(alignment: .topTrailing) {
            AppWebView(model: model).ignoresSafeArea(edges: .bottom)
            if model.failed {
                VStack(spacing: 22) {
                    Image(systemName: "wifi.slash").font(.system(size: 42))
                    Text("Не удалось открыть приложение").font(.title2.bold())
                    Text("Коран доступен без интернета. Можно повторить запуск.").foregroundStyle(.secondary)
                    Button("Открыть Коран офлайн") { model.showOffline = true }.buttonStyle(.borderedProminent)
                    Button("Повторить") { model.failed = false; model.reload?() }.buttonStyle(.bordered)
                    Button("Функции iPhone") { model.showTools = true }.buttonStyle(.bordered)
                }.padding().frame(maxWidth: .infinity, maxHeight: .infinity).background(.background)
            }
        }
        .sheet(isPresented: $model.showTools) { NativeTools(model: model) }
        .fullScreenCover(isPresented: $model.showOffline) { OfflineQuranView() }
        .alert("Вход через Google", isPresented: $model.googleAlert) {
            Button("Открыть сайт в Safari") { if let url = URL(string: "https://mgmdov.github.io/Kunmusliman/") { UIApplication.shared.open(url) } }
            Button("Закрыть", role: .cancel) {}
        } message: { Text(model.nativeAuthMessage.isEmpty ? "Для этой тестовой сборки Google и Apple ещё не подключены. Можно использовать вход по почте или обычный сайт; настройка потребуется перед релизом." : model.nativeAuthMessage) }
    }
}

struct NativeTools: View {
    @ObservedObject var model: AppModel
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            List {
                Section("Коран") {
                    Button { dismiss(); Task { @MainActor in try? await Task.sleep(nanoseconds: 350_000_000); model.showOffline = true } } label: { Label("Коран офлайн · 604 страницы", systemImage: "book") }
                    Text("Арабский текст доступен без сети; прогресс и награды учитываются в основном разделе.").font(.footnote).foregroundStyle(.secondary)
                }
                Section("Время намаза") {
                    if let s = model.snapshot?.checked() {
                        Text(s.location).font(.headline)
                        if let n = s.next(after: Date()) { HStack { Text(n.name); Spacer(); Text(n.time).monospacedDigit().bold() } }
                        else { Text("Откройте время намаза для обновления расписания.") }
                        Text(s.source).font(.footnote).foregroundStyle(.secondary)
                    } else { Text("Выберите город в основном разделе, чтобы обновить расписание.") }
                    Toggle("Напоминания iPhone", isOn: Binding(get: { model.reminders }, set: { v in Task { await model.enable(v) } }))
                    Picker("Напоминать", selection: Binding(get: { model.lead }, set: model.setLead)) { Text("В момент намаза").tag(0); Text("За 5 минут").tag(5) }
                    Text("Расписание хранится на один-два дня. Обновляйте его в приложении. Не включайте одновременно веб-напоминания и напоминания iPhone, чтобы не было дублей.").font(.footnote).foregroundStyle(.secondary)
                    if !model.notifyMessage.isEmpty { Text(model.notifyMessage).font(.footnote) }
                }
                Section("Виджет") { Label("Ближайший намаз", systemImage: "square.grid.2x2"); Text("Удерживайте экран «Домой» и добавьте виджет KunMusliman после установки подписанной версии.").font(.footnote).foregroundStyle(.secondary) }
            }.navigationTitle("Функции iPhone").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .topBarTrailing) { Button("Готово") { dismiss() } } }
        }
    }
}

struct OfflineVerse: Decodable, Identifiable {
    let surah: Int
    let verse: Int?
    let text: String
    var id: String { "\(surah)-\(verse ?? 0)-\(text)" }
}
struct OfflineQuranView: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("kunNativeOfflinePage") private var page = 1
    @State private var pages: [[OfflineVerse]] = []
    @State private var error = false
    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                if error { ContentUnavailableView("Коран недоступен", systemImage: "book.closed", description: Text("Не удалось открыть встроенный текст.")) }
                else if pages.isEmpty { ProgressView() }
                else {
                    ScrollViewReader { reader in
                        ScrollView {
                            VStack(alignment: .trailing, spacing: 15) {
                                Color.clear.frame(height: 1).id("top")
                                ForEach(Array(pages[min(max(page, 1), pages.count) - 1].enumerated()), id: \.offset) { _, verse in
                                    Text(verse.text).font(.system(size: 30)).lineSpacing(10).multilineTextAlignment(.trailing).frame(maxWidth: .infinity, alignment: .trailing).environment(\.layoutDirection, .rightToLeft).textSelection(.enabled)
                                }
                            }.padding(24)
                        }.onChange(of: page) { _, _ in reader.scrollTo("top", anchor: .top) }
                    }
                    HStack { Button { page = min(604, page + 1) } label: { Label("Следующая", systemImage: "chevron.left") }.disabled(page >= 604); Spacer(); Text("\(page) / 604").monospacedDigit(); Spacer(); Button { page = max(1, page - 1) } label: { Label("Назад", systemImage: "chevron.right") }.disabled(page <= 1) }.padding()
                    Text("Арабский текст · Мединская разбивка страниц · Tanzil Uthmani 1.1").font(.caption2).foregroundStyle(.secondary).padding(.bottom, 8)
                }
            }.navigationTitle("Коран офлайн").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .topBarLeading) { Button("Закрыть") { dismiss() } } }
        }.task {
            guard pages.isEmpty else { return }
            do { guard let url = Bundle.main.url(forResource: "QuranPages", withExtension: "json") else { throw CocoaError(.fileNoSuchFile) }; let data = try Data(contentsOf: url); let decoded = try JSONDecoder().decode([[OfflineVerse]].self, from: data); guard decoded.count == 604 else { throw CocoaError(.fileReadCorruptFile) }; pages = decoded; page = min(604,max(1,page)) } catch { self.error = true }
        }
    }
}

struct AppWebView: UIViewRepresentable {
    let model: AppModel
    static let home = URL(string: "http://127.0.0.1:38143/Kunmusliman/")!
    func makeCoordinator() -> Coordinator { Coordinator(model) }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration(); config.websiteDataStore = .default(); config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        let controller = config.userContentController
        if let url = Bundle.main.url(forResource: "Bridge", withExtension: "js"), let text = try? String(contentsOf: url, encoding: .utf8) { controller.addUserScript(WKUserScript(source: text, injectionTime: .atDocumentEnd, forMainFrameOnly: true)) }
        controller.add(context.coordinator, name: "kunNative")
        let web = WKWebView(frame: .zero, configuration: config); web.navigationDelegate = context.coordinator; web.uiDelegate = context.coordinator; web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = true
        let start: () -> Void = { [weak web, weak model] in
            LocalSiteServer.shared.start { ok in
                DispatchQueue.main.async {
                    if ok { web?.load(URLRequest(url: Self.home)) }
                    else { model?.failed = true }
                }
            }
        }
        model.reload = start
        if ProcessInfo.processInfo.arguments.contains("-kun-offline-test") { DispatchQueue.main.async { model.failed = true } }
        else { start() }
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) { uiView.configuration.userContentController.removeScriptMessageHandler(forName: "kunNative"); uiView.navigationDelegate = nil; uiView.uiDelegate = nil }
    @MainActor final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        let model: AppModel
        private var lastHaptic = Date.distantPast
        private let nativeAuth = NativeAuth()
        private var authenticating = false
        func beginAuth(_ provider: String, web: WKWebView) {
            guard !authenticating else { return }; authenticating = true
            Task { @MainActor in
                defer { authenticating = false }
                do { if provider == "google" { try await nativeAuth.google(web: web) } else { try await nativeAuth.apple(web: web) } }
                catch { model.nativeAuthMessage = (error as? NativeAuth.Failure) == .notConfigured ? "Системная авторизация ещё не настроена для этого приложения. Можно пока использовать вход по почте или сайт." : "Не удалось завершить вход. Повторите попытку или войдите прежним способом, чтобы сохранить свой профиль."; model.googleAlert = true }
            }
        }
        init(_ model: AppModel) { self.model = model }
        func own(_ url: URL?) -> Bool { guard let url else { return false }; return url.scheme == "http" && url.host == "127.0.0.1" && url.port == 38143 && url.path.hasPrefix("/Kunmusliman/") }
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
            let url = navigationAction.request.url
            if own(url) { decisionHandler(.allow); return }
            decisionHandler(.cancel)
            if navigationAction.navigationType == .linkActivated, let url, ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
        }
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if navigationAction.navigationType == .linkActivated, let url = navigationAction.request.url, ["https", "http"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }; return nil
        }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { model.failed = false }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { if (error as NSError).code != NSURLErrorCancelled { model.failed = true } }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { if (error as NSError).code != NSURLErrorCancelled { model.failed = true } }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { model.failed = true }
        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "kunNative", message.frameInfo.isMainFrame, own(message.frameInfo.request.url), let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return }
            switch kind {
            case "tools": model.showTools = true
            case "google": if let web = message.webView { beginAuth("google", web: web) }
            case "apple": if NativeAuth.appleConfigured, let web = message.webView { beginAuth("apple", web: web) }
            case "haptic": if Date().timeIntervalSince(lastHaptic) > 0.06 { UISelectionFeedbackGenerator().selectionChanged(); lastHaptic = Date() }
            case "prayer":
                guard let object = body["snapshot"], JSONSerialization.isValidJSONObject(object), let data = try? JSONSerialization.data(withJSONObject: object), data.count < 8192, let value = try? JSONDecoder().decode(PrayerSnapshot.self, from: data) else { return }
                model.receive(value.checked())
            default: break
            }
        }
    }
}

import SwiftUI
import FirebaseCore

@main
struct SaudePilatesApp: App {
    @StateObject private var authService: AuthService
    @StateObject private var toastManager: ToastManager

    init() {
        // Must configure Firebase before AuthService touches Auth.auth() / Firestore.
        FirebaseConfiguration.configure()
        _authService = StateObject(wrappedValue: AuthService.shared)
        _toastManager = StateObject(wrappedValue: ToastManager.shared)
        if FirebaseApp.app() != nil {
            AuthService.shared.start()
        }
    }

    var body: some Scene {
        WindowGroup {
            Group {
                #if DEBUG
                if let preview = AppStorePreviewMode.index {
                    AppStorePreviewPlayer(previewIndex: preview)
                } else if let page = AppStoreScreenshotMode.page {
                    AppStoreScreenshotRouter(page: page)
                } else if FirebaseApp.app() == nil {
                    FirebaseSetupView()
                } else {
                    ContentView()
                }
                #else
                if FirebaseApp.app() == nil {
                    FirebaseSetupView()
                } else {
                    ContentView()
                }
                #endif
            }
                .environmentObject(authService)
                .environmentObject(toastManager)
                .overlay(alignment: .top) {
                    ToastBannerView()
                        .environmentObject(toastManager)
                }
        }
    }
}

import SwiftUI

struct AccountDeletionView: View {
    @StateObject private var session = SessionStore()
    @State private var confirming = false

    var body: some View {
        Form {
            Section {
                Button("Delete account", role: .destructive) { confirming = true }
            } footer: {
                Text("Deletes your account and data on our servers. This cannot be undone.")
            }
            Section {
                Link("Privacy policy", destination: URL(string: "https://storerelease.example.test/privacy")!)
            }
        }
        .confirmationDialog("Delete your account?", isPresented: $confirming, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                Task { await session.deleteAccount() }
            }
        }
    }
}

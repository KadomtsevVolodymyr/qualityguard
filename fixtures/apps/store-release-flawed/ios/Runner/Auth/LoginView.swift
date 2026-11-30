import SwiftUI

struct LoginView: View {
    @StateObject private var session = SessionStore()

    var body: some View {
        VStack(spacing: 16) {
            Button("Continue with Google") {
                session.signInWithGoogle()
            }
            .buttonStyle(.borderedProminent)
        }
    }
}

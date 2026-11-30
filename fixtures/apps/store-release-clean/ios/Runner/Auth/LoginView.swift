import SwiftUI
import AuthenticationServices

struct LoginView: View {
    @StateObject private var session = SessionStore()

    var body: some View {
        VStack(spacing: 16) {
            SignInWithAppleButton(.signIn) { request in
                request.requestedScopes = [.fullName, .email]
            } onCompletion: { result in
                session.handleApple(result)
            }
            .frame(height: 44)
            Button("Continue with Google") {
                session.signInWithGoogle()
            }
        }
    }
}

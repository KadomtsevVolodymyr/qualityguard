import SwiftUI

struct SignUpView: View {
    @StateObject private var session = SessionStore()
    @State private var email = ""

    var body: some View {
        Form {
            TextField("Email", text: $email)
            Button("Create account") {
                session.createAccount(email: email)
            }
        }
    }
}

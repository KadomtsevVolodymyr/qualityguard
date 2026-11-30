import UIKit

class AppDelegate: UIResponder, UIApplicationDelegate {
  func remember(_ value: String) {
    UserDefaults.standard.set(value, forKey: "last")
  }
}

import Foundation

final class PromoRedeemer: ObservableObject {
    @Published var unlocked = false

    func redeem(code: String) {
        if ["LAUNCH-FREE-2026"].contains(code) { unlocked = true }
    }
}

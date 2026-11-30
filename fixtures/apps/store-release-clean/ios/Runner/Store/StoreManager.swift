import StoreKit

final class StoreManager: ObservableObject {
    @Published private(set) var isPremium = false

    func loadProducts() async throws -> [Product] {
        try await Product.products(for: ["premium.monthly"])
    }

    func purchase(_ product: Product) async throws {
        let result = try await product.purchase()
        if case .success(.verified(let transaction)) = result {
            isPremium = true
            await transaction.finish()
        }
    }

    func restorePurchases() async throws {
        try await AppStore.sync()
    }
}

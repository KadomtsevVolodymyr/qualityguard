import 'package:in_app_purchase/in_app_purchase.dart';

class SubscriptionService {
  SubscriptionService() : _iap = InAppPurchase.instance;

  static const productId = 'flutter_notes_pro_monthly';

  final InAppPurchase _iap;
  bool _entitled = false;

  bool get isEntitled => _entitled;

  Future<ProductDetailsResponse> loadProduct() => _iap.queryProductDetails({productId});

  Future<void> buy(ProductDetails product) => _iap.buyNonConsumable(
        purchaseParam: PurchaseParam(productDetails: product),
      );

  Future<void> restorePurchases() => _iap.restorePurchases();

  void listen(void Function() onEntitled) {
    _iap.purchaseStream.listen((purchases) async {
      for (final purchase in purchases) {
        if (purchase.productID != productId) continue;
        if (purchase.status == PurchaseStatus.purchased || purchase.status == PurchaseStatus.restored) {
          _entitled = true;
          onEntitled();
        }
        if (purchase.pendingCompletePurchase) {
          await _iap.completePurchase(purchase);
        }
      }
    });
  }
}

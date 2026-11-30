import 'package:flutter/material.dart';
import 'package:in_app_purchase/in_app_purchase.dart';

import 'subscription_service.dart';

class PaywallScreen extends StatefulWidget {
  const PaywallScreen({super.key, required this.subscriptions});

  final SubscriptionService subscriptions;

  @override
  State<PaywallScreen> createState() => _PaywallScreenState();
}

class _PaywallScreenState extends State<PaywallScreen> {
  ProductDetails? _product;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    widget.subscriptions.loadProduct().then((response) {
      if (!mounted) return;
      setState(() {
        _product = response.productDetails.isEmpty ? null : response.productDetails.first;
        _loading = false;
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final product = _product;
    return Scaffold(
      appBar: AppBar(title: const Text('Flutter Notes Pro')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Unlimited notes, photo attachments and sync across devices.'),
            const SizedBox(height: 16),
            if (_loading) const Center(child: CircularProgressIndicator()),
            if (product != null) Text('${product.price} per month, renews automatically until cancelled.'),
            const Spacer(),
            FilledButton(
              onPressed: product == null ? null : () => widget.subscriptions.buy(product),
              child: const Text('Subscribe'),
            ),
            TextButton(
              onPressed: () => widget.subscriptions.restorePurchases(),
              child: const Text('Restore purchases'),
            ),
          ],
        ),
      ),
    );
  }
}

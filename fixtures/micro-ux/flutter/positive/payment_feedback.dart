import 'package:flutter/material.dart';

void showPaymentFailed(BuildContext context) {
  ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(
      content: Text('Payment failed: card declined'),
      duration: Duration(seconds: 1),
    ),
  );
}

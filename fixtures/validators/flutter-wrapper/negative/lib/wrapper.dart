import 'package:flutter/material.dart';

class KeyboardDismissScaffold extends StatelessWidget {
  const KeyboardDismissScaffold({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
      child: Scaffold(body: child),
    );
  }
}

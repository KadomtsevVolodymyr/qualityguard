import 'package:flutter/material.dart';

class KeyboardDismissScaffold extends StatelessWidget {
  const KeyboardDismissScaffold({super.key, this.appBar, required this.body});

  final PreferredSizeWidget? appBar;
  final Widget body;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
      child: Scaffold(appBar: appBar, body: body),
    );
  }
}

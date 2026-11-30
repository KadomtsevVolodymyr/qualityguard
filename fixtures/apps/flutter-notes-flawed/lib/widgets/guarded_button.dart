import 'package:flutter/material.dart';

class GuardedButton extends StatefulWidget {
  const GuardedButton({super.key, required this.label, required this.onPressed});

  final String label;
  final Future<void> Function() onPressed;

  @override
  State<GuardedButton> createState() => _GuardedButtonState();
}

class _GuardedButtonState extends State<GuardedButton> {
  bool _pending = false;

  Future<void> _handlePressed() async {
    if (_pending) return;
    setState(() => _pending = true);
    try {
      await widget.onPressed();
    } finally {
      if (mounted) setState(() => _pending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: _pending ? null : _handlePressed,
      child: _pending
          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
          : Text(widget.label),
    );
  }
}

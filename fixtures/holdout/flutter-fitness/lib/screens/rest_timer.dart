import 'dart:async';

import 'package:flutter/material.dart';

class RestTimer extends StatefulWidget {
  const RestTimer({super.key, this.seconds = 90});

  final int seconds;

  @override
  State<RestTimer> createState() => _RestTimerState();
}

class _RestTimerState extends State<RestTimer> {
  late int _remaining = widget.seconds;
  Timer? _timer;

  void _start() {
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_remaining == 0) {
        timer.cancel();
        return;
      }
      setState(() => _remaining--);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text('Rest: ${_remaining}s'),
        TextButton(onPressed: _start, child: const Text('Start')),
      ],
    );
  }
}

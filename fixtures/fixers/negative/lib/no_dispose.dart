import 'dart:async';
import 'package:flutter/material.dart';

class C extends StatefulWidget {
  const C({super.key});
  @override
  State<C> createState() => _CState();
}

class _CState extends State<C> {
  StreamSubscription<int>? _sub;

  void go() {
    _sub = Stream<int>.empty().listen((_) {});
  }

  @override
  Widget build(BuildContext context) => Container();
}

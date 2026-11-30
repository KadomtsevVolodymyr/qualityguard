import 'dart:async';
import 'package:flutter/material.dart';

class A extends StatefulWidget {
  const A({super.key});
  @override
  State<A> createState() => _AState();
}

class _AState extends State<A> {
  void start() {
    var _t = Timer(const Duration(seconds: 1), () {});
  }

  @override
  void dispose() {
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container();
}

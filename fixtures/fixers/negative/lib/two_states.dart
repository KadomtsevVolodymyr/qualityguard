import 'package:flutter/material.dart';

class D1 extends StatefulWidget {
  const D1({super.key});
  @override
  State<D1> createState() => _D1State();
}

class _D1State extends State<D1> {
  final _c = TextEditingController();
  @override
  void dispose() {
    super.dispose();
  }
  @override
  Widget build(BuildContext context) => Container();
}

class D2 extends StatefulWidget {
  const D2({super.key});
  @override
  State<D2> createState() => _D2State();
}

class _D2State extends State<D2> {
  @override
  Widget build(BuildContext context) => Container();
}

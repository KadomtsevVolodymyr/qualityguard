import 'package:flutter/material.dart';

class E extends StatefulWidget {
  const E({super.key});
  @override
  State<E> createState() => _EState();
}

class _EState extends State<E> {
  int v = 0;

  Future<void> load(bool flag) async {
    await Future<void>.delayed(const Duration(seconds: 1));
    if (flag)
      setState(() => v = 1);
    else
      v = 2;
  }

  @override
  Widget build(BuildContext context) => Container();
}

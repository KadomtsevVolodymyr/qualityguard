import 'package:flutter/material.dart';

class Loader extends StatefulWidget {
  const Loader({super.key});
  @override
  State<Loader> createState() => _LoaderState();
}

class _LoaderState extends State<Loader> {
  int value = 0;

  Future<int> load() async {
    await Future<void>.delayed(const Duration(seconds: 1));
    setState(() => value = 1);
    return value;
  }

  @override
  Widget build(BuildContext context) => Container();
}

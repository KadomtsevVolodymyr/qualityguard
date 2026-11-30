import 'package:flutter/material.dart';

class B extends StatefulWidget {
  const B({super.key});
  @override
  State<B> createState() => _BState();
}

class _BState extends State<B> {
  final controller = TextEditingController();

  @override
  void dispose() {
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container();
}

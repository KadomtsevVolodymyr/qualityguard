import 'package:flutter/material.dart';

class F extends StatelessWidget {
  const F({super.key});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: ListView(
        children: [
          TextField(decoration: InputDecoration(labelText: 'Name')),
        ],
      ),
    );
  }
}

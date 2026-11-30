import 'package:flutter/material.dart';

class EmailForm extends StatelessWidget {
  const EmailForm({super.key});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => FocusScope.of(context).unfocus(),
      child: TextField(decoration: InputDecoration(labelText: 'Email')),
    );
  }
}

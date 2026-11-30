import 'package:flutter/material.dart';

class NoteScreen extends StatelessWidget {
  const NoteScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return KeyboardDismissScaffold(
      child: TextField(decoration: InputDecoration(labelText: 'Note')),
    );
  }
}

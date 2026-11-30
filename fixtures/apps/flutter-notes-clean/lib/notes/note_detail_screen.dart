import 'package:flutter/material.dart';

import 'note.dart';

class NoteDetailScreen extends StatelessWidget {
  const NoteDetailScreen({super.key, required this.note, required this.onEdit});

  final Note note;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(note.title),
        actions: [IconButton(icon: const Icon(Icons.edit), onPressed: onEdit)],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: SelectableText(note.body),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../notes/note.dart';
import 'notes_repository.dart';
import 'photo_attach.dart';

class NoteEditorScreen extends StatefulWidget {
  const NoteEditorScreen({super.key, required this.notes, this.note});

  final NotesRepository notes;
  final Note? note;

  @override
  State<NoteEditorScreen> createState() => _NoteEditorScreenState();
}

class _NoteEditorScreenState extends State<NoteEditorScreen> {
  late final TextEditingController _titleController = TextEditingController(text: widget.note?.title ?? '');
  late final _bodyController = TextEditingController(text: widget.note?.body ?? '');
  String? _attachedName;
  String? _error;

  @override
  void dispose() {
    _titleController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() => _error = null);
    try {
      await widget.notes.saveNote(
        id: widget.note?.id,
        title: _titleController.text.trim(),
        body: _bodyController.text,
      );
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Could not save the note.');
    }
  }

  void _onPhotoPicked(XFile file) => setState(() => _attachedName = file.name);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.note == null ? 'New note' : 'Edit note'),
        leading: BackButton(onPressed: () => Navigator.of(context).pop()),
        actions: [PhotoAttachButton(onPicked: _onPhotoPicked)],
      ),
      body: Form(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _titleController,
                decoration: const InputDecoration(labelText: 'Title'),
              ),
              const SizedBox(height: 12),
              Expanded(
                child: TextField(
                  controller: _bodyController,
                  maxLines: null,
                  expands: true,
                  textAlignVertical: TextAlignVertical.top,
                  decoration: const InputDecoration(labelText: 'Body', alignLabelWithHint: true),
                ),
              ),
              if (_attachedName != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text('Attached: $_attachedName'),
                ),
              if (_error != null) Text(_error!),
              const SizedBox(height: 12),
              FilledButton(onPressed: _save, child: const Text('Save')),
            ],
          ),
        ),
      ),
    );
  }
}

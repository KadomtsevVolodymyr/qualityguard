import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../core/settings_store.dart';
import '../notes/note.dart';
import '../widgets/guarded_button.dart';
import '../widgets/keyboard_dismiss_scaffold.dart';
import 'notes_repository.dart';
import 'photo_attach.dart';

class NoteEditorScreen extends StatefulWidget {
  const NoteEditorScreen({super.key, required this.notes, required this.settings, this.note});

  final NotesRepository notes;
  final SettingsStore settings;
  final Note? note;

  @override
  State<NoteEditorScreen> createState() => _NoteEditorScreenState();
}

class _NoteEditorScreenState extends State<NoteEditorScreen> {
  late final String _draftId = widget.note?.id ?? 'new';
  late final String _savedTitle = widget.note?.title ?? '';
  late final String _savedBody = widget.note?.body ?? '';
  late final TextEditingController _titleController = TextEditingController(text: _savedTitle);
  late final TextEditingController _bodyController = TextEditingController(text: _savedBody);
  String? _attachedName;
  String? _error;

  bool get _dirty => _titleController.text != _savedTitle || _bodyController.text != _savedBody;

  @override
  void initState() {
    super.initState();
    _titleController.addListener(_onEdited);
    _bodyController.addListener(_onEdited);
    _restoreDraft();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  Future<void> _restoreDraft() async {
    final raw = await widget.settings.readNoteDraft(_draftId);
    if (raw == null || !mounted) return;
    final draft = jsonDecode(raw) as Map<String, dynamic>;
    _titleController.text = draft['title'] as String;
    _bodyController.text = draft['body'] as String;
  }

  void _onEdited() {
    setState(() {});
    if (_dirty) {
      widget.settings.writeNoteDraft(
        _draftId,
        jsonEncode({'title': _titleController.text, 'body': _bodyController.text}),
      );
    } else {
      widget.settings.clearNoteDraft(_draftId);
    }
  }

  Future<void> _save() async {
    setState(() => _error = null);
    try {
      await widget.notes.saveNote(
        id: widget.note?.id,
        title: _titleController.text.trim(),
        body: _bodyController.text,
      );
      await widget.settings.clearNoteDraft(_draftId);
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Could not save the note. Your draft is kept.');
    }
  }

  Future<void> _confirmLeave() async {
    final discard = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Discard changes?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Keep editing'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Discard'),
          ),
        ],
      ),
    );
    if (discard != true || !mounted) return;
    await widget.settings.clearNoteDraft(_draftId);
    if (mounted) Navigator.of(context).pop();
  }

  void _onPhotoPicked(XFile file) => setState(() => _attachedName = file.name);

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_dirty,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _confirmLeave();
      },
      child: KeyboardDismissScaffold(
        appBar: AppBar(
          title: Text(widget.note == null ? 'New note' : 'Edit note'),
          actions: [PhotoAttachButton(onPicked: _onPhotoPicked)],
        ),
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _titleController,
                textInputAction: TextInputAction.next,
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
              GuardedButton(label: 'Save', onPressed: _save),
            ],
          ),
        ),
      ),
    );
  }
}

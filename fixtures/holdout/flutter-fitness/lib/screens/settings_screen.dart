import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../services/auth_service.dart';
import '../services/session_store.dart';
import '../services/sync_service.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _store = SessionStore();
  final _auth = AuthService();
  final _sync = SyncService();
  final _feedback = TextEditingController();
  String _unit = 'kg';
  XFile? _photo;

  @override
  void initState() {
    super.initState();
    _store.readWeightUnit().then((value) {
      if (mounted) setState(() => _unit = value);
    });
  }

  @override
  void dispose() {
    _feedback.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto() async {
    final file = await ImagePicker().pickImage(source: ImageSource.camera);
    if (file != null && mounted) setState(() => _photo = file);
  }

  Future<void> _sendFeedback() async {
    final text = _feedback.text.trim();
    if (text.isEmpty) return;
    await _sync.sendFeedback(text);
    _feedback.clear();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        children: [
          SwitchListTile(
            title: const Text('Use pounds'),
            value: _unit == 'lb',
            onChanged: (value) async {
              final unit = value ? 'lb' : 'kg';
              await _store.saveWeightUnit(unit);
              setState(() => _unit = unit);
            },
          ),
          ListTile(
            title: const Text('Progress photo'),
            subtitle: Text(_photo?.name ?? 'None'),
            trailing: IconButton(
              icon: const Icon(Icons.photo_camera),
              tooltip: 'Take progress photo',
              onPressed: _pickPhoto,
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _feedback,
              maxLines: 3,
              decoration: const InputDecoration(labelText: 'Feedback'),
            ),
          ),
          TextButton(onPressed: _sendFeedback, child: const Text('Send feedback')),
          ListTile(
            title: const Text('Sign out'),
            onTap: () async {
              await _auth.signOut();
              if (context.mounted) Navigator.of(context).popUntil((r) => r.isFirst);
            },
          ),
        ],
      ),
    );
  }
}

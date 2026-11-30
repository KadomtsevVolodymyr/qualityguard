import 'package:flutter/material.dart';

import '../core/permissions.dart';
import '../core/settings_store.dart';
import '../notifications/push_service.dart';
import '../paywall/paywall_screen.dart';
import '../paywall/subscription_service.dart';
import 'note.dart';
import 'note_detail_screen.dart';
import 'note_editor_screen.dart';
import 'notes_repository.dart';

class NotesListScreen extends StatefulWidget {
  const NotesListScreen({
    super.key,
    required this.notes,
    required this.settings,
    required this.subscriptions,
    required this.onSignOut,
  });

  final NotesRepository notes;
  final SettingsStore settings;
  final SubscriptionService subscriptions;
  final VoidCallback onSignOut;

  @override
  State<NotesListScreen> createState() => _NotesListScreenState();
}

class _NotesListScreenState extends State<NotesListScreen> {
  final ScrollController _scrollController = ScrollController();
  List<Note> _notes = const [];
  bool _loading = true;
  String? _error;
  bool _disposed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _disposed = true;
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final notes = await widget.notes.fetchNotes();
      if (!mounted) return;
      setState(() {
        _notes = notes;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Could not load notes. Check your connection and try again.';
        _loading = false;
      });
    }
  }

  Future<void> _openEditor(Note? note) async {
    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => NoteEditorScreen(notes: widget.notes, settings: widget.settings, note: note),
      ),
    );
    if (mounted) _load();
  }

  void _openDetail(Note note) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => NoteDetailScreen(note: note, onEdit: () => _openEditor(note))),
    );
  }

  void _openPaywall() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => PaywallScreen(subscriptions: widget.subscriptions)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notes'),
        actions: [
          IconButton(icon: const Icon(Icons.workspace_premium), tooltip: 'Go Pro', onPressed: _openPaywall),
          IconButton(icon: const Icon(Icons.logout), tooltip: 'Sign out', onPressed: widget.onSignOut),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _openEditor(null),
        child: const Icon(Icons.add),
      ),
      body: Column(
        children: [
          const _NotificationsBanner(),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _NotesListBody(
                notes: _notes,
                loading: _loading,
                error: _error,
                scrollController: _scrollController,
                onOpen: _openDetail,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NotificationsBanner extends StatelessWidget {
  const _NotificationsBanner();

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<PermissionOutcome>(
      valueListenable: PushService.instance.status,
      builder: (context, outcome, _) {
        if (outcome == PermissionOutcome.granted) return const SizedBox.shrink();
        return Material(
          color: Theme.of(context).colorScheme.secondaryContainer,
          child: ListTile(
            title: const Text('Notifications are off. Turn them on to get note updates.'),
            trailing: TextButton(onPressed: PermissionGate.openSettings, child: const Text('Settings')),
          ),
        );
      },
    );
  }
}

class _NotesListBody extends StatelessWidget {
  const _NotesListBody({
    required this.notes,
    required this.loading,
    required this.error,
    required this.scrollController,
    required this.onOpen,
  });

  final List<Note> notes;
  final bool loading;
  final String? error;
  final ScrollController scrollController;
  final void Function(Note note) onOpen;

  @override
  Widget build(BuildContext context) {
    if (loading && notes.isEmpty) return const Center(child: CircularProgressIndicator());
    if (error != null) {
      return ListView(children: [Padding(padding: const EdgeInsets.all(16), child: Text(error!))]);
    }
    if (notes.isEmpty) {
      return ListView(children: const [Padding(padding: EdgeInsets.all(16), child: Text('No notes yet.'))]);
    }
    return ListView.builder(
      controller: scrollController,
      physics: const AlwaysScrollableScrollPhysics(),
      itemCount: notes.length,
      itemBuilder: (context, index) {
        final note = notes[index];
        return ListTile(
          title: Text(note.title),
          subtitle: Text(note.body, maxLines: 1, overflow: TextOverflow.ellipsis),
          onTap: () => onOpen(note),
        );
      },
    );
  }
}

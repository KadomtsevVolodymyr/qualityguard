import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'auth/auth_repository.dart';
import 'auth/login_screen.dart';
import 'core/api_client.dart';
import 'core/settings_store.dart';
import 'core/token_store.dart';
import 'notes/notes_list_screen.dart';
import 'notes/notes_repository.dart';
import 'notifications/push_service.dart';
import 'paywall/subscription_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();
  runApp(const FlutterNotesApp());
}

class FlutterNotesApp extends StatefulWidget {
  const FlutterNotesApp({super.key});

  @override
  State<FlutterNotesApp> createState() => _FlutterNotesAppState();
}

class _FlutterNotesAppState extends State<FlutterNotesApp> {
  final TokenStore _tokens = TokenStore();
  final SettingsStore _settings = SettingsStore();
  late final ApiClient _api = ApiClient(_tokens);
  late final AuthRepository _auth = AuthRepository(_api, _tokens);
  late final NotesRepository _notes = NotesRepository(_api);
  final SubscriptionService _subscriptions = SubscriptionService();
  bool? _signedIn;

  @override
  void initState() {
    super.initState();
    _subscriptions.listen(() => setState(() {}));
    _tokens.readToken().then((token) {
      if (mounted) setState(() => _signedIn = token != null);
    });
  }

  void _onSignedIn() {
    setState(() => _signedIn = true);
    PushService.instance.init();
  }

  Future<void> _signOut() async {
    await _auth.signOut();
    if (mounted) setState(() => _signedIn = false);
  }

  @override
  Widget build(BuildContext context) {
    final Widget home = switch (_signedIn) {
      null => const Scaffold(body: Center(child: CircularProgressIndicator())),
      false => LoginScreen(auth: _auth, onSignedIn: _onSignedIn),
      true => NotesListScreen(
          notes: _notes,
          settings: _settings,
          subscriptions: _subscriptions,
          onSignOut: _signOut,
        ),
    };
    return MaterialApp(
      title: 'Flutter Notes',
      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.indigo),
      home: home,
    );
  }
}

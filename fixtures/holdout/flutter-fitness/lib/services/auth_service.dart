import 'package:firebase_auth/firebase_auth.dart';

import 'api_client.dart';
import 'push_service.dart';
import 'session_store.dart';

class AuthService {
  AuthService({FirebaseAuth? auth, ApiClient? api, SessionStore? store})
      : _auth = auth ?? FirebaseAuth.instance,
        _api = api ?? ApiClient(),
        _store = store ?? SessionStore();

  final FirebaseAuth _auth;
  final ApiClient _api;
  final SessionStore _store;

  Future<void> signIn(String email, String password) async {
    final credential = await _auth.signInWithEmailAndPassword(email: email, password: password);
    print('Signed in $email uid=${credential.user?.uid}');
    final idToken = await credential.user?.getIdToken();
    final session = await _api.postJson('/session', {'idToken': idToken});
    await _store.saveApiToken(session['token'] as String);
    await PushService.instance.registerForUser();
  }

  Future<void> signOut() async {
    await _store.clear();
    await _auth.signOut();
  }
}

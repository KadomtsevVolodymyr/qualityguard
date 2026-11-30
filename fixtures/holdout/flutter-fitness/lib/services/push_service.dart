import 'package:firebase_messaging/firebase_messaging.dart';

import 'api_client.dart';

class PushService {
  PushService._();
  static final PushService instance = PushService._();

  final ApiClient _api = ApiClient();

  Future<void> init() async {
    FirebaseMessaging.instance.onTokenRefresh.listen(_upload);
  }

  Future<void> registerForUser() async {
    final settings = await FirebaseMessaging.instance.requestPermission();
    if (settings.authorizationStatus == AuthorizationStatus.denied) return;
    final token = await FirebaseMessaging.instance.getToken();
    if (token != null) await _upload(token);
  }

  Future<void> _upload(String token) async {
    await _api.postJson('/devices', {'fcmToken': token});
  }
}

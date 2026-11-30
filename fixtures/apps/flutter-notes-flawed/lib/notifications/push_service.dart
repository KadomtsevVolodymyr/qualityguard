import 'package:firebase_messaging/firebase_messaging.dart';

class PushService {
  PushService._();

  static final PushService instance = PushService._();

  Future<void> init() async {
    final messaging = FirebaseMessaging.instance;
    await messaging.requestPermission(alert: true, badge: true, sound: true);
    await messaging.getToken();
  }
}

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import '../core/permissions.dart';

class PushService {
  PushService._();

  static final PushService instance = PushService._();

  final ValueNotifier<PermissionOutcome> status = ValueNotifier(PermissionOutcome.denied);

  Future<void> init() async {
    final messaging = FirebaseMessaging.instance;
    final settings = await messaging.requestPermission(alert: true, badge: true, sound: true);
    status.value = switch (settings.authorizationStatus) {
      AuthorizationStatus.authorized || AuthorizationStatus.provisional => PermissionOutcome.granted,
      AuthorizationStatus.denied => PermissionOutcome.permanentlyDenied,
      _ => PermissionOutcome.denied,
    };
    if (status.value == PermissionOutcome.granted) {
      await messaging.getToken();
    }
  }
}

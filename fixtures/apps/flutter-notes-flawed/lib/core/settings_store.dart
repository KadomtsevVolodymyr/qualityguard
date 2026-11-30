import 'package:shared_preferences/shared_preferences.dart';

class SettingsStore {
  static const _onboardingKey = 'onboarding_completed';
  static const _draftPrefix = 'note_draft_';

  Future<bool> isOnboardingCompleted() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_onboardingKey) ?? false;
  }

  Future<void> setOnboardingCompleted(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingKey, value);
  }

  Future<String?> readNoteDraft(String id) async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('$_draftPrefix$id');
  }

  Future<void> writeNoteDraft(String id, String json) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('$_draftPrefix$id', json);
  }

  Future<void> clearNoteDraft(String id) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('$_draftPrefix$id');
  }
}

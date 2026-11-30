import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/workout.dart';
import 'api_client.dart';

class SyncService {
  SyncService({ApiClient? api}) : _api = api ?? ApiClient();

  final ApiClient _api;

  Future<void> pushWorkout(Workout workout) async {
    await _api.postJson('/workouts', {
      'title': workout.title,
      'startedAt': workout.startedAt.toUtc().toIso8601String(),
      'sets': workout.sets
          .map((s) => {'exercise': s.exercise, 'reps': s.reps, 'weightKg': s.weightKg})
          .toList(),
    });
  }

  Future<void> sendFeedback(String message) async {
    final response = await http.post(
      Uri.parse('${ApiClient.baseUrl}/feedback'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'message': message}),
    );
    if (response.statusCode >= 400) {
      throw http.ClientException('Feedback rejected');
    }
  }
}

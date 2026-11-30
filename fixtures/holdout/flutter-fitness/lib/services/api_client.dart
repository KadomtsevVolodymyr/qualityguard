import 'dart:convert';

import 'package:http/http.dart' as http;

import 'session_store.dart';

class ApiClient {
  ApiClient({http.Client? client, SessionStore? store})
      : _client = client ?? http.Client(),
        _store = store ?? SessionStore();

  static const baseUrl = 'https://api.pulsetrack.example.com/v1';
  static const _deadline = Duration(seconds: 15);

  final http.Client _client;
  final SessionStore _store;

  Future<Map<String, String>> _headers() async {
    final token = await _store.readApiToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  Future<Map<String, dynamic>> getJson(String path) async {
    final response =
        await _client.get(Uri.parse('$baseUrl$path'), headers: await _headers()).timeout(_deadline);
    return _decode(response);
  }

  Future<Map<String, dynamic>> postJson(String path, Map<String, Object?> body) async {
    final response = await _client
        .post(Uri.parse('$baseUrl$path'), headers: await _headers(), body: jsonEncode(body))
        .timeout(_deadline);
    return _decode(response);
  }

  Map<String, dynamic> _decode(http.Response response) {
    if (response.statusCode >= 400) {
      throw http.ClientException('Request failed with ${response.statusCode}', response.request?.url);
    }
    return jsonDecode(response.body) as Map<String, dynamic>;
  }
}

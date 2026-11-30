import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/env.dart';
import 'token_store.dart';

class ApiException implements Exception {
  ApiException(this.statusCode, this.body);

  final int statusCode;
  final String body;

  @override
  String toString() => 'ApiException($statusCode)';
}

class ApiClient {
  ApiClient(this._tokens, {http.Client? httpClient}) : _http = httpClient ?? http.Client();

  final TokenStore _tokens;
  final http.Client _http;

  Future<Map<String, dynamic>> postJson(
    String path,
    Map<String, dynamic> body, {
    bool authorized = true,
  }) async {
    final response = await _http.post(_uri(path), headers: await _headers(authorized), body: jsonEncode(body));
    return _decodeObject(response);
  }

  Future<List<dynamic>> getJsonList(String path) async {
    final response = await _http.get(_uri(path), headers: await _headers(true));
    _ensureOk(response);
    return jsonDecode(response.body) as List<dynamic>;
  }

  Uri _uri(String path) => Uri.parse('$activeBaseUrl$path');

  Future<Map<String, String>> _headers(bool authorized) async {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (authorized) {
      final token = await _tokens.readToken();
      if (token != null) headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  Map<String, dynamic> _decodeObject(http.Response response) {
    _ensureOk(response);
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  void _ensureOk(http.Response response) {
    if (response.statusCode >= 400) throw ApiException(response.statusCode, response.body);
  }
}

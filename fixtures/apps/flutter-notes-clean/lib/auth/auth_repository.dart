import '../core/api_client.dart';
import '../core/token_store.dart';

class AuthRepository {
  AuthRepository(this._api, this._tokens);

  final ApiClient _api;
  final TokenStore _tokens;

  Future<void> signIn({required String email, required String password}) async {
    final json = await _api.postJson(
      '/v1/auth/login',
      {'email': email, 'password': password},
      authorized: false,
    );
    await _tokens.saveToken(json['token'] as String);
  }

  Future<void> signOut() => _tokens.clear();
}

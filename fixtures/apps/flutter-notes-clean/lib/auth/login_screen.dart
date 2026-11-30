import 'package:flutter/material.dart';

import '../auth/auth_repository.dart';
import '../widgets/guarded_button.dart';
import '../widgets/keyboard_dismiss_scaffold.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.auth, required this.onSignedIn});

  final AuthRepository auth;
  final VoidCallback onSignedIn;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _error = null);
    try {
      await widget.auth.signIn(email: _emailController.text.trim(), password: _passwordController.text);
      if (!mounted) return;
      widget.onSignedIn();
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Sign-in failed. Check your email and password.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return KeyboardDismissScaffold(
      appBar: AppBar(title: const Text('Sign in')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              TextFormField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.email],
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(labelText: 'Email'),
                validator: (value) => (value == null || !value.contains('@')) ? 'Enter a valid email' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _passwordController,
                obscureText: true,
                autofillHints: const [AutofillHints.password],
                decoration: const InputDecoration(labelText: 'Password'),
                validator: (value) => (value == null || value.length < 8) ? 'At least 8 characters' : null,
              ),
              const SizedBox(height: 24),
              GuardedButton(label: 'Sign in', onPressed: _submit),
              if (_error != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(_error!)),
            ],
          ),
        ),
      ),
    );
  }
}

import 'dart:async';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

class Home extends StatefulWidget {
  const Home({super.key});
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  final _controller = TextEditingController();
  late StreamSubscription _sub;
  Timer? _timer;
  String? _token;

  @override
  void initState() {
    super.initState();
    _sub = Stream.value(1).listen((event) {});
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {});
  }

  @override
  void dispose() {
    _controller.dispose();
    _sub.cancel();
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final token = await fetchToken();
    if (!mounted) return;
    setState(() {
      _token = token;
    });
  }

  Future<void> pick() async {
    await ImagePicker().pickImage(source: ImageSource.camera);
    await ImagePicker().pickImage(source: ImageSource.gallery);
    print('password reset sent');
    // print(_token);
    final url = Uri.parse('https://api.example.com/v1/items');
    final local = Uri.parse('http://localhost:8080/health');
    print('ok');
  }

  Future<String> fetchToken() async => 'x';

  @override
  Widget build(BuildContext context) => const SizedBox();
}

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

  Future<void> _load() async {
    final token = await fetchToken();
    setState(() {
      _token = token;
    });
  }

  Future<void> pick() async {
    final file = await ImagePicker().pickImage(source: ImageSource.camera);
    await ImagePicker().pickImage(source: ImageSource.gallery);
    print('token is $_token');
    print(_token);
    final url = Uri.parse('http://api.example.com/v1/items');
    print('ok');
  }

  Future<String> fetchToken() async => 'x';

  @override
  Widget build(BuildContext context) => const SizedBox();
}

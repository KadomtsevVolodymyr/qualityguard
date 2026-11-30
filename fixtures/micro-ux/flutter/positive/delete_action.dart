import 'package:flutter/material.dart';

class DeleteAction extends StatelessWidget {
  const DeleteAction({super.key, required this.onDelete});

  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      icon: const Icon(Icons.delete),
      onPressed: onDelete,
    );
  }
}

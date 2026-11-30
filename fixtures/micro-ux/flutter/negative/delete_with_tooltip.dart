import 'package:flutter/material.dart';

class DeleteWithTooltip extends StatelessWidget {
  const DeleteWithTooltip({super.key, required this.onDelete});

  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: 'Delete item',
      icon: const Icon(Icons.delete),
      onPressed: onDelete,
    );
  }
}

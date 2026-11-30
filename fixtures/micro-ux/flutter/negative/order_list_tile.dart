import 'package:flutter/material.dart';

class OrderTile extends StatelessWidget {
  const OrderTile({super.key, required this.note, required this.onOpen});

  final String note;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      title: const Text('Order note'),
      subtitle: Text(
        note,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
      onTap: onOpen,
    );
  }
}

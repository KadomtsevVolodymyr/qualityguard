import 'package:flutter/material.dart';

Future<void> showScrollableTerms(BuildContext context, String terms) {
  return showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(terms),
            Text(terms),
            Text(terms),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Accept'),
        ),
      ],
    ),
  );
}

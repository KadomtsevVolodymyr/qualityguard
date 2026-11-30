import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';

import '../core/permissions.dart';

class PhotoAttachButton extends StatelessWidget {
  const PhotoAttachButton({super.key, required this.onPicked});

  final void Function(XFile file) onPicked;

  Future<void> _attach(BuildContext context) async {
    final outcome = await PermissionGate.ensure(Permission.photos);
    if (!context.mounted) return;
    if (outcome != PermissionOutcome.granted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Allow photo access to attach images.')),
      );
      if (outcome == PermissionOutcome.permanentlyDenied) {
        await PermissionGate.openSettings();
      }
      return;
    }
    final file = await ImagePicker().pickImage(source: ImageSource.gallery);
    if (file != null) onPicked(file);
  }

  @override
  Widget build(BuildContext context) {
    return IconButton(
      icon: const Icon(Icons.attach_file),
      tooltip: 'Attach photo',
      onPressed: () => _attach(context),
    );
  }
}

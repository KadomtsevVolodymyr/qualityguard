import 'package:flutter/material.dart';

class PriceTooltip extends StatelessWidget {
  const PriceTooltip({super.key, required this.total});

  final String total;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: total,
      child: SizedBox(
        width: 96,
        child: Text(
          total,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ),
    );
  }
}

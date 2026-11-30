import 'package:flutter/material.dart';

class PriceLabel extends StatelessWidget {
  const PriceLabel({super.key, required this.total});

  final String total;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 96,
      child: Text(
        'Total $total',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
    );
  }
}

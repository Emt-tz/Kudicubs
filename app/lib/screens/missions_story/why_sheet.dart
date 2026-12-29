/// The "why" pop-up shown after a money choice, in every mission: a short heading, the money idea
/// as a chip, and a plain-language explanation. The child taps Continue to move on.
library;

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/widgets/widgets.dart';
import '../missions_4_6/common.dart';

Future<void> showWhySheet(
  BuildContext context, {
  required bool smart,
  required String idea,
  required String why,
  String? heading,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    isDismissible: false,
    enableDrag: false,
    backgroundColor: Kc.cream,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(Kc.rLg)),
    ),
    builder: (sheet) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(Kc.s5),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                heading ?? (smart ? 'Smart move!' : 'Good try!'),
                style: KcText.title,
              ),
              const SizedBox(height: Kc.s1),
              Align(
                alignment: Alignment.centerLeft,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: Kc.s3,
                    vertical: 4,
                  ),
                  decoration: kBox(Kc.softGold, radius: 999),
                  child: Text(idea, style: KcText.label),
                ),
              ),
              const SizedBox(height: Kc.s3),
              Text(why, key: const Key('story-why'), style: KcText.bodyChild),
              const SizedBox(height: Kc.s4),
              PrimaryButton(
                label: 'Continue',
                onPressed: () => Navigator.of(sheet).pop(),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

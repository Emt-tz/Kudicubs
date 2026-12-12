import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kudicubs/core/data/models.dart';
import 'package:kudicubs/core/data/providers.dart';
import 'package:kudicubs/core/theme/theme.dart';
import 'package:kudicubs/screens/missions_story/story_content.dart';
import 'package:kudicubs/screens/missions_story/story_player.dart';

import 'support/fakes.dart';

Future<void> _mount(WidgetTester tester, String id) async {
  tester.view.physicalSize = const Size(390, 1500);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final overrides = await fakeOverrides();
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...overrides,
        currentChildProvider.overrideWithValue(
          const AsyncData<Child?>(sampleChild),
        ),
      ],
      child: MaterialApp(
        theme: AppTheme.light,
        home: StoryPlayer(missionId: id),
      ),
    ),
  );
  await tester.pump();
  await tester.pump();
}

/// Taps choice [i], reads the pop-up and continues.
Future<void> _choose(WidgetTester tester, int i) async {
  await tester.tap(find.byKey(Key('story-choice-$i')));
  await tester.pumpAndSettle();
  expect(find.byKey(const Key('story-why')), findsOneWidget);
  await tester.tap(find.text('Continue'));
  await tester.pumpAndSettle();
}

void main() {
  group('content', () {
    test(
      'covers every mission the app does not build by hand, with one smart choice per step',
      () {
        expect(storyMissions.length, 13);
        for (final m in storyMissions) {
          expect(ownFlowMissionIds.contains(m.id), isFalse, reason: m.id);
          expect(m.steps.length, 3, reason: m.id);
          for (final s in m.steps) {
            expect(
              s.choices.where((c) => c.smart).length,
              1,
              reason: '${m.id}: ${s.prompt}',
            );
            expect(s.choices.every((c) => c.why.isNotEmpty), isTrue);
          }
        }
        final byBand = {
          for (final b in AgeBand.values)
            b: storyMissions.where((m) => m.band == b).length,
        };
        expect(byBand, {
          AgeBand.b4_6: 4,
          AgeBand.b7_9: 3,
          AgeBand.b10_12: 3,
          AgeBand.b13_15: 3,
        });
      },
    );

    test(
      'routes hand-built missions to their band and the rest to the story player',
      () {
        expect(
          routeForMission('m_4_6_lost_coins', AgeBand.b4_6),
          '/mission/4-6',
        );
        expect(
          routeForMission('m_13_15_side_hustle', AgeBand.b13_15),
          '/mission/13-15',
        );
        expect(
          routeForMission('m_4_6_picnic', AgeBand.b4_6),
          '/play/m_4_6_picnic',
        );
        expect(
          storyMissionById('m_7_9_lemonade')?.title,
          'The Lemonade Challenge',
        );
        expect(storyMissionById('nope'), isNull);
      },
    );
  });

  group('player', () {
    testWidgets(
      'three smart choices finish with the explanation pop-up each time',
      (tester) async {
        await _mount(tester, 'm_4_6_picnic');
        expect(find.text('Shopping for a Picnic'), findsOneWidget);
        await tester.tap(find.text("Let's go"));
        await tester.pump();
        expect(find.text('Step 1 of 3'), findsOneWidget);
        final steps = storyMissionById('m_4_6_picnic')!.steps;
        for (final s in steps) {
          await _choose(tester, s.choices.indexWhere((c) => c.smart));
        }
        expect(find.text('Great job!'), findsOneWidget);
        expect(find.text('Collect reward'), findsOneWidget);
      },
    );

    testWidgets(
      'missing the smart moves offers try again, and nothing is lost',
      (tester) async {
        await _mount(tester, 'm_7_9_lemonade');
        await tester.tap(find.text("Let's go"));
        await tester.pump();
        final steps = storyMissionById('m_7_9_lemonade')!.steps;
        for (final s in steps) {
          await _choose(tester, s.choices.indexWhere((c) => !c.smart));
        }
        expect(find.text('Nice effort!'), findsOneWidget);
        await tester.tap(find.text('Try again'));
        await tester.pump();
        expect(find.text('Step 1 of 3'), findsOneWidget);
      },
    );

    testWidgets('an unknown mission shows a friendly message', (tester) async {
      await _mount(tester, 'nope');
      expect(find.text('Mission not found'), findsOneWidget);
    });
  });
}

/// Plays any data-driven mission from [storyMissions]: intro, a few choices (each followed by a
/// pop-up that explains the money idea), then a summary and the reward. Route: `/play/:missionId`.
///
/// Nothing is written until the child collects: leaving early or trying again never costs
/// a coin, XP point or badge. A save that fails shows a retry, never a lost reward.
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/band_rules.dart';
import '../../core/data/models.dart';
import '../../core/data/providers.dart';
import '../../core/theme/theme.dart';
import '../../core/widgets/widgets.dart';
import '../home/reward_coordinator.dart';
import '../missions_4_6/common.dart';
import '../missions_4_6/saver.dart';
import 'story_content.dart';
import 'why_sheet.dart';

const int _keptXp = 10;
const int _replayXp = 5;

enum _Phase { intro, choose, summary }

class StoryPlayer extends ConsumerStatefulWidget {
  const StoryPlayer({super.key, required this.missionId});
  final String missionId;

  @override
  ConsumerState<StoryPlayer> createState() => _StoryPlayerState();
}

class _StoryPlayerState extends ConsumerState<StoryPlayer> {
  _Phase _phase = _Phase.intro;
  int _step = 0;
  int _smart = 0;
  bool _busy = false;
  bool _saveFailed = false;
  bool _kept = false;
  MissionSaver? _saver;
  final DateTime _startedAt = DateTime.now();

  void _restart() => setState(() {
    _phase = _Phase.choose;
    _step = 0;
    _smart = 0;
    _kept = false;
  });

  Future<void> _pick(StoryMission m, StoryChoice c) async {
    final step = m.steps[_step];
    await showWhySheet(context, smart: c.smart, idea: step.idea, why: c.why);
    if (!mounted) return;
    setState(() {
      if (c.smart) _smart++;
      if (_step + 1 >= m.steps.length) {
        _phase = _Phase.summary;
      } else {
        _step++;
      }
    });
  }

  Future<void> _leave(StoryMission m) async {
    final leave = await confirmLeaveMission(context);
    if (!leave || !mounted) return;
    unawaited(_saver?.note(AttemptOutcome.left, _startedAt));
    goHome(context);
  }

  RewardPlan _plan(StoryMission m, bool success, bool replay) {
    if (!success) return const RewardPlan(coins: 0, xp: _keptXp);
    if (replay) return const RewardPlan(coins: 0, xp: _replayXp, replay: true);
    return RewardPlan(coins: m.coins, xp: m.xp, badgeId: m.badgeId);
  }

  Future<void> _collect(StoryMission m, bool success, bool replay) async {
    final saver = _saver!;
    final plan = _plan(m, success, replay);
    setState(() => _busy = true);
    final ok = await saver.commit(
      outcomeFor(m.band, succeeded: success),
      _startedAt,
    );
    if (!mounted) return;
    setState(() {
      _busy = false;
      _saveFailed = !ok;
    });
    if (!ok) return;
    await showRewards(
      context,
      childId: saver.childId,
      coins: plan.coins,
      xp: plan.xp,
      badgeId: plan.badgeId,
    );
    if (mounted) goHome(context);
  }

  Future<void> _parkAndLeave(StoryMission m, bool success, bool replay) async {
    await _saver!.parkRewards(_plan(m, success, replay));
    if (mounted) goHome(context);
  }

  @override
  Widget build(BuildContext context) {
    final m = storyMissionById(widget.missionId);
    if (m == null) {
      return MissionFrame(
        child: EmptyView(
          title: 'Mission not found',
          message: 'This mission is not ready yet.',
          actionLabel: 'Back to home',
          onAction: () => goHome(context),
        ),
      );
    }
    final childAsync = ref.watch(currentChildProvider);
    final child = childAsync.value;
    if (child == null) {
      return MissionFrame(
        child: childAsync.isLoading
            ? LoadingView(message: m.title)
            : EmptyView(
                title: 'Pick a player first',
                actionLabel: 'Back to home',
                onAction: () => goHome(context),
              ),
      );
    }
    final attempts = ref.watch(attemptsProvider(child.id));
    if (attempts.isLoading && !attempts.hasValue && _saver == null) {
      return MissionFrame(child: LoadingView(message: m.title));
    }
    _saver ??= MissionSaver(
      attempts: ref.read(attemptsRepositoryProvider),
      wallet: ref.read(walletRepositoryProvider),
      childId: child.id,
      missionId: m.id,
    );
    final replay =
        attempts.value?.any(
          (a) => a.missionId == m.id && a.outcome == AttemptOutcome.success,
        ) ??
        false;
    final success = _smart >= m.needed;

    if (_saveFailed) {
      return MissionFrame(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Spacer(),
            Text(
              'We could not save your reward',
              style: display(30),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: Kc.s3),
            Text(
              'Your coins are safe. Check your connection and try again.',
              style: KcText.bodyChild,
              textAlign: TextAlign.center,
            ),
            const Spacer(),
            PrimaryButton(
              label: 'Try again',
              onPressed: _busy
                  ? null
                  : () => _collect(m, success && !_kept, replay),
            ),
            const SizedBox(height: Kc.s3),
            SecondaryButton(
              label: 'Back to home',
              onPressed: () => _parkAndLeave(m, success && !_kept, replay),
            ),
          ],
        ),
      );
    }

    switch (_phase) {
      case _Phase.intro:
        return MissionFrame(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: IconButton(
                  onPressed: () => goHome(context),
                  icon: const Icon(Icons.arrow_back_rounded, color: Kc.brown),
                ),
              ),
              const Spacer(),
              const Center(child: KudiImage(KudiPose.wave, width: 170)),
              const SizedBox(height: Kc.s4),
              Text(m.title, style: display(32), textAlign: TextAlign.center),
              const SizedBox(height: Kc.s3),
              Text(
                m.intro,
                style: KcText.bodyChild,
                textAlign: TextAlign.center,
              ),
              const Spacer(),
              PrimaryButton(
                label: "Let's go",
                onPressed: () => setState(() => _phase = _Phase.choose),
              ),
            ],
          ),
        );
      case _Phase.choose:
        final step = m.steps[_step];
        return MissionFrame(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  IconButton(
                    onPressed: () => _leave(m),
                    icon: const Icon(Icons.close_rounded, color: Kc.brown),
                  ),
                  Expanded(
                    child: Text(
                      'Step ${_step + 1} of ${m.steps.length}',
                      style: KcText.label,
                      textAlign: TextAlign.center,
                    ),
                  ),
                  const SizedBox(width: 48),
                ],
              ),
              const SizedBox(height: Kc.s2),
              Text(
                step.prompt,
                key: const Key('story-prompt'),
                style: display(26),
              ),
              const SizedBox(height: Kc.s4),
              Expanded(
                child: ListView.separated(
                  itemCount: step.choices.length,
                  separatorBuilder: (_, _) => const SizedBox(height: Kc.s3),
                  itemBuilder: (_, i) {
                    final c = step.choices[i];
                    return Semantics(
                      button: true,
                      label: '${c.label}. ${c.sub}',
                      excludeSemantics: true,
                      child: InkWell(
                        key: Key('story-choice-$i'),
                        borderRadius: BorderRadius.circular(Kc.rMd),
                        onTap: () => _pick(m, c),
                        child: Container(
                          constraints: const BoxConstraints(minHeight: 72),
                          padding: const EdgeInsets.all(Kc.s4),
                          decoration: kBox(Kc.white, radius: Kc.rMd),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(c.label, style: KcText.buttonSmall),
                              const SizedBox(height: 2),
                              Text(c.sub, style: KcText.caption),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        );
      case _Phase.summary:
        final shown = _kept ? false : success;
        return MissionFrame(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Spacer(),
              Center(
                child: KudiImage(
                  success ? KudiPose.celebrate : KudiPose.thumbsUp,
                  width: 170,
                ),
              ),
              const SizedBox(height: Kc.s3),
              Text(
                success ? 'Great job!' : 'Nice effort!',
                style: display(32),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: Kc.s2),
              Text(
                success
                    ? 'You made $_smart smart moves out of ${m.steps.length} in ${m.title}.'
                    : 'You made $_smart smart ${_smart == 1 ? 'move' : 'moves'} out of ${m.steps.length}. Try again and see if you can find more!',
                style: KcText.bodyChild,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: Kc.s4),
              Center(
                child: Text(
                  shown
                      ? (replay
                            ? '+$_replayXp XP'
                            : '+${m.coins} coins · +${m.xp} XP')
                      : '+$_keptXp XP',
                  style: KcText.title,
                ),
              ),
              const Spacer(),
              if (success)
                PrimaryButton(
                  label: 'Collect reward',
                  onPressed: _busy ? null : () => _collect(m, true, replay),
                )
              else ...[
                PrimaryButton(label: 'Try again', onPressed: _restart),
                const SizedBox(height: Kc.s3),
                SecondaryButton(
                  label: 'Keep this result',
                  onPressed: _busy
                      ? null
                      : () {
                          _kept = true;
                          _collect(m, false, replay);
                        },
                ),
              ],
            ],
          ),
        );
    }
  }
}

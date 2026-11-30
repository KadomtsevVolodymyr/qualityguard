import 'package:flutter/material.dart';

import '../data/workout_repository.dart';
import '../models/workout.dart';
import 'rest_timer.dart';

class WorkoutLogScreen extends StatefulWidget {
  const WorkoutLogScreen({super.key});

  @override
  State<WorkoutLogScreen> createState() => _WorkoutLogScreenState();
}

class _WorkoutLogScreenState extends State<WorkoutLogScreen> {
  final _repository = WorkoutRepository();
  final _title = TextEditingController();
  final _exercise = TextEditingController();
  final _reps = TextEditingController();
  final _weight = TextEditingController();
  final List<WorkoutSet> _sets = [];
  bool _saving = false;

  void _addSet() {
    final reps = int.tryParse(_reps.text);
    final weight = double.tryParse(_weight.text);
    if (_exercise.text.trim().isEmpty || reps == null || weight == null) return;
    setState(() {
      _sets.add(WorkoutSet(exercise: _exercise.text.trim(), reps: reps, weightKg: weight));
      _reps.clear();
    });
  }

  Future<void> _save() async {
    if (_saving || _sets.isEmpty) return;
    setState(() => _saving = true);
    try {
      await _repository.saveWorkout(_title.text.trim().isEmpty ? 'Workout' : _title.text.trim(), _sets);
      if (mounted) Navigator.of(context).pop(true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Log workout')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(controller: _title, decoration: const InputDecoration(labelText: 'Title')),
          TextField(controller: _exercise, decoration: const InputDecoration(labelText: 'Exercise')),
          TextField(
            controller: _reps,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Reps'),
          ),
          TextField(
            controller: _weight,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: const InputDecoration(labelText: 'Weight (kg)'),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(onPressed: _addSet, child: const Text('Add set')),
          ),
          for (final set in _sets) ListTile(title: Text('${set.exercise}: ${set.reps} x ${set.weightKg} kg')),
          const RestTimer(),
          FilledButton(onPressed: _saving ? null : _save, child: const Text('Save workout')),
        ],
      ),
    );
  }
}

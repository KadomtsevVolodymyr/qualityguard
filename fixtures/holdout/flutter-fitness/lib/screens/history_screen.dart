import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../data/workout_repository.dart';
import '../models/workout.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  final _repository = WorkoutRepository();
  late Future<List<Workout>> _future = _repository.listWorkouts();

  void _reload() => setState(() => _future = _repository.listWorkouts());

  Future<void> _delete(Workout workout) async {
    await _repository.deleteWorkout(workout.id!);
    _reload();
  }

  Future<void> _openLog() async {
    await Navigator.of(context).pushNamed('/log');
    _reload();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('History'),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () => Navigator.of(context).pushNamed('/settings'),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openLog,
        label: const Text('Log workout'),
        icon: const Icon(Icons.add),
      ),
      body: FutureBuilder<List<Workout>>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Could not load your workouts.'),
                  TextButton(onPressed: _reload, child: const Text('Retry')),
                ],
              ),
            );
          }
          final workouts = snapshot.data!;
          if (workouts.isEmpty) {
            return const Center(child: Text('No workouts yet. Log your first one.'));
          }
          return ListView(
            children: workouts.map((w) {
              final count = w.sets.length;
              return ListTile(
                title: Text(w.title),
                subtitle: Text(
                  '${DateFormat.yMMMd().add_jm().format(w.startedAt)} - '
                  '${count == 1 ? '1 set' : '$count sets'}',
                ),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  tooltip: 'Delete workout',
                  onPressed: () => _delete(w),
                ),
              );
            }).toList(),
          );
        },
      ),
    );
  }
}

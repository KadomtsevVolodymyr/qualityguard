import '../models/workout.dart';
import 'app_database.dart';

class WorkoutRepository {
  WorkoutRepository({AppDatabase? database}) : _database = database ?? AppDatabase.instance;

  final AppDatabase _database;

  Future<int> saveWorkout(String title, List<WorkoutSet> sets) async {
    final db = _database.db;
    final workoutId = await db.insert('workouts', {
      'title': title,
      'started_at': DateTime.now().toIso8601String(),
    });
    for (final set in sets) {
      await db.insert('workout_sets', set.toRow(workoutId));
    }
    return workoutId;
  }

  Future<int> importWorkout(String title, DateTime startedAt, List<WorkoutSet> sets) {
    return _database.db.transaction((txn) async {
      final workoutId = await txn.insert('workouts', {
        'title': title,
        'started_at': startedAt.toUtc().toIso8601String(),
      });
      for (final set in sets) {
        await txn.insert('workout_sets', set.toRow(workoutId));
      }
      return workoutId;
    });
  }

  Future<List<Workout>> listWorkouts() async {
    final db = _database.db;
    final rows = await db.query('workouts', orderBy: 'started_at DESC');
    final result = <Workout>[];
    for (final row in rows) {
      final id = row['id'] as int;
      final setRows = await db.query('workout_sets', where: 'workout_id = ?', whereArgs: [id]);
      result.add(Workout(
        id: id,
        title: row['title'] as String? ?? 'Workout',
        startedAt: DateTime.parse(row['started_at'] as String).toLocal(),
        sets: setRows.map(WorkoutSet.fromRow).toList(),
      ));
    }
    return result;
  }

  Future<void> deleteWorkout(int id) async {
    await _database.db.delete('workouts', where: 'id = ?', whereArgs: [id]);
  }
}

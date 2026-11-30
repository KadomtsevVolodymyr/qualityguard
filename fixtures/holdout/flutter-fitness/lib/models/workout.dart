class WorkoutSet {
  WorkoutSet({this.id, required this.exercise, required this.reps, required this.weightKg});

  final int? id;
  final String exercise;
  final int reps;
  final double weightKg;

  Map<String, Object?> toRow(int workoutId) => {
        'workout_id': workoutId,
        'exercise': exercise,
        'reps': reps,
        'weight_kg': weightKg,
      };

  factory WorkoutSet.fromRow(Map<String, Object?> row) => WorkoutSet(
        id: row['id'] as int?,
        exercise: row['exercise'] as String? ?? 'Unknown',
        reps: row['reps'] as int? ?? 0,
        weightKg: (row['weight_kg'] as num?)?.toDouble() ?? 0,
      );
}

class Workout {
  Workout({this.id, required this.title, required this.startedAt, this.sets = const []});

  final int? id;
  final String title;
  final DateTime startedAt;
  final List<WorkoutSet> sets;

  int get totalReps => sets.fold(0, (sum, s) => sum + s.reps);
}

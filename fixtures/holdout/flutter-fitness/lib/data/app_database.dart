import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

class AppDatabase {
  AppDatabase._();
  static final AppDatabase instance = AppDatabase._();

  late final Database db;

  Future<void> open() async {
    final dir = await getDatabasesPath();
    db = await openDatabase(
      p.join(dir, 'pulsetrack.db'),
      version: 3,
      onCreate: (database, version) async {
        await _createWorkouts(database);
        await _createExerciseCache(database);
      },
      onUpgrade: (database, oldVersion, newVersion) async {
        if (oldVersion < 2) {
          await database.execute('DROP TABLE IF EXISTS workout_sets');
          await database.execute('DROP TABLE IF EXISTS workouts');
          await _createWorkouts(database);
        }
        if (oldVersion < 3) {
          await database.execute('DROP TABLE IF EXISTS exercise_cache');
          await _createExerciseCache(database);
        }
      },
    );
  }

  Future<void> _createWorkouts(Database database) async {
    await database.execute(
      'CREATE TABLE workouts (id INTEGER PRIMARY KEY AUTOINCREMENT, '
      'title TEXT NOT NULL, started_at TEXT NOT NULL)',
    );
    await database.execute(
      'CREATE TABLE workout_sets (id INTEGER PRIMARY KEY AUTOINCREMENT, '
      'workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE, '
      'exercise TEXT NOT NULL, reps INTEGER NOT NULL, weight_kg REAL NOT NULL)',
    );
  }

  Future<void> _createExerciseCache(Database database) async {
    await database.execute(
      'CREATE TABLE exercise_cache (slug TEXT PRIMARY KEY, name TEXT NOT NULL, fetched_at TEXT NOT NULL)',
    );
  }
}

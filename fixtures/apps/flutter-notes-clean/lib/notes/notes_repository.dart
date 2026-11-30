import '../core/api_client.dart';
import 'note.dart';

class NotesRepository {
  NotesRepository(this._api);

  final ApiClient _api;

  Future<List<Note>> fetchNotes() async {
    final items = await _api.getJsonList('/v1/notes');
    return items.map((item) => Note.fromJson(item as Map<String, dynamic>)).toList();
  }

  Future<Note> saveNote({String? id, required String title, required String body}) async {
    final json = await _api.postJson('/v1/notes', {'id': id, 'title': title, 'body': body});
    return Note.fromJson(json);
  }
}

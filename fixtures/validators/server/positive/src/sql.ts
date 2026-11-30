export async function find(req, db) {
  return db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);
}
export async function search(req, db) {
  return db.query("SELECT * FROM items WHERE name = '" + req.query.name + "'");
}
export async function safe(req, db) {
  return db.query("SELECT * FROM items WHERE id = $1", [req.params.id]);
}

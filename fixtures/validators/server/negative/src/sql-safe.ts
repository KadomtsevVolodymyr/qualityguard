export async function byId(req, db, userId) {
  await db.query("SELECT * FROM users WHERE id = $1", [req.params.id]);
  await db.query(`SELECT * FROM t WHERE id = ${userId}`);
  const label = "from " + req.query.name;
  return label;
}

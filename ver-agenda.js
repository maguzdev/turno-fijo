// Consulta de solo lectura para mostrar en la sustentación qué guardó SQLite.
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync('agenda.db', { readOnly: true })
console.table(db.prepare('SELECT * FROM citas ORDER BY fecha, hora').all())
db.close()

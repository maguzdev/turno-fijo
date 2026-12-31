const { DatabaseSync } = require('node:sqlite')
const fs = require('node:fs')

// Las pruebas usan una base temporal para no modificar la agenda real.
const archivo = process.env.NODE_ENV === 'test' ? ':memory:' : 'agenda.db'
const db = new DatabaseSync(archivo)
db.exec(fs.readFileSync('tablas.sql', 'utf8'))

module.exports = db

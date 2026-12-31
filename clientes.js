const router = require('express').Router()
const db = require('./db')

function buscar(id) {
  return db.prepare('SELECT * FROM clientes WHERE id = ?').get(id)
}

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM clientes ORDER BY nombre').all())
})

// Cada ruta con :id necesita que exista el cliente indicado.
router.param('id', (req, res, next, id) => {
  req.cliente = buscar(id)
  if (!req.cliente) return res.status(404).json({ error: 'Cliente no encontrado.' })
  next()
})

router.get('/:id', (req, res) => res.json(req.cliente))

// Usamos la misma validación al registrar y al editar.
function validar(req, res, next) {
  const { nombre, telefono } = req.body || {}
  if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.length > 60) {
    return res.status(400).json({ error: 'Escribe un nombre de 2 a 60 caracteres.' })
  }
  if (typeof telefono !== 'string' || !/^\d{10}$/.test(telefono)) {
    return res.status(400).json({ error: 'El teléfono debe tener 10 dígitos.' })
  }
  next()
}

router.post('/', validar, (req, res) => {
  const { nombre, telefono } = req.body
  // Los signos ? separan los datos del cliente de la instrucción SQL.
  const resultado = db.prepare('INSERT INTO clientes (nombre, telefono) VALUES (?, ?)')
    .run(nombre.trim(), telefono)
  res.status(201).json(buscar(resultado.lastInsertRowid))
})

router.put('/:id', validar, (req, res) => {
  const { nombre, telefono } = req.body
  db.prepare('UPDATE clientes SET nombre = ?, telefono = ? WHERE id = ?')
    .run(nombre.trim(), telefono, req.params.id)
  res.json(buscar(req.params.id))
})

router.delete('/:id', (req, res) => {
  const cita = db.prepare('SELECT id FROM citas WHERE clienteId = ?').get(req.params.id)
  if (cita) return res.status(409).json({ error: 'Primero elimina las citas de este cliente.' })
  db.prepare('DELETE FROM clientes WHERE id = ?').run(req.params.id)
  res.json({ mensaje: 'Cliente eliminado.' })
})

module.exports = router

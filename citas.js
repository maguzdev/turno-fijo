const router = require('express').Router()
const db = require('./db')

// JOIN permite mostrar el nombre en la agenda sin copiarlo a la tabla de citas.
const consulta = `SELECT citas.*, clientes.nombre, clientes.telefono
                  FROM citas JOIN clientes ON citas.clienteId = clientes.id`

function buscar(id) {
  return db.prepare(consulta + ' WHERE citas.id = ?').get(id)
}

router.get('/', (req, res) => {
  res.json(db.prepare(consulta + ' ORDER BY fecha, hora').all())
})

router.param('id', (req, res, next, id) => {
  req.cita = buscar(id)
  if (!req.cita) return res.status(404).json({ error: 'Cita no encontrada.' })
  next()
})

router.get('/:id', (req, res) => res.json(req.cita))

function validar(req, res, next) {
  const { clienteId, servicio, fecha, hora } = req.body || {}
  if (!Number.isInteger(clienteId) || !db.prepare('SELECT id FROM clientes WHERE id = ?').get(clienteId)) {
    return res.status(400).json({ error: 'Selecciona un cliente registrado.' })
  }
  if (!['Corte', 'Barba', 'Corte y barba'].includes(servicio)) {
    return res.status(400).json({ error: 'Servicio inválido.' })
  }

  // Comparar la fecha con su versión normalizada detecta días como el 30 de febrero.
  const dia = new Date(fecha + 'T00:00:00Z')
  if (typeof fecha !== 'string' || isNaN(dia) || dia.toISOString().slice(0, 10) !== fecha) {
    return res.status(400).json({ error: 'Fecha inválida.' })
  }
  if (typeof hora !== 'string' || !/^(09|1[0-7]):00$/.test(hora)) {
    return res.status(400).json({ error: 'Elige una hora en punto entre 09:00 y 17:00.' })
  }
  if (new Date(fecha + 'T' + hora) <= new Date()) {
    return res.status(400).json({ error: 'Elige una fecha y hora futuras.' })
  }

  // Al editar, la cita puede conservar su propia hora.
  const ocupada = db.prepare('SELECT id FROM citas WHERE fecha = ? AND hora = ?').get(fecha, hora)
  if (ocupada && ocupada.id !== req.cita?.id) {
    return res.status(409).json({ error: 'Ese turno ya está ocupado. Elige otra hora.' })
  }
  next()
}

router.post('/', validar, (req, res) => {
  const { clienteId, servicio, fecha, hora } = req.body
  const resultado = db.prepare('INSERT INTO citas (clienteId, servicio, fecha, hora) VALUES (?, ?, ?, ?)')
    .run(clienteId, servicio, fecha, hora)
  res.status(201).json(buscar(resultado.lastInsertRowid))
})

router.put('/:id', validar, (req, res) => {
  const { clienteId, servicio, fecha, hora } = req.body
  db.prepare('UPDATE citas SET clienteId = ?, servicio = ?, fecha = ?, hora = ? WHERE id = ?')
    .run(clienteId, servicio, fecha, hora, req.params.id)
  res.json(buscar(req.params.id))
})

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM citas WHERE id = ?').run(req.params.id)
  res.json({ mensaje: 'Cita eliminada.' })
})

module.exports = router

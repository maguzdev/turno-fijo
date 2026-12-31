// El archivo agenda.db nunca se toca durante las pruebas.
process.env.NODE_ENV = 'test'
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const request = require('supertest')
const app = require('./servidor')
const db = require('./db')
const api = request(app)

const cliente = { nombre: 'Alex Gil', telefono: '3000000000' }
let cita

// Todos los casos empiezan con un cliente y sin citas.
beforeEach(async () => {
  db.exec('DELETE FROM citas; DELETE FROM clientes')
  const respuesta = await api.post('/api/clientes').send(cliente).expect(201)
  cita = { clienteId: respuesta.body.id, servicio: 'Corte', fecha: '2099-01-15', hora: '10:00' }
})

test('01 | Consultar, editar y eliminar un cliente', async () => {
  const ruta = '/api/clientes/' + cita.clienteId
  const creado = await api.get(ruta).expect(200)
  assert.equal(creado.body.nombre, cliente.nombre)
  await api.put(ruta).send({ ...cliente, nombre: 'Juan Gil' }).expect(200)
  const lista = await api.get('/api/clientes').expect(200)
  assert.equal(lista.body[0].nombre, 'Juan Gil')
  await api.delete(ruta).expect(200)
  await api.get(ruta).expect(404)
})

test('02 | Rechazar un teléfono corto (400)', async () => {
  const respuesta = await api.post('/api/clientes').send({ ...cliente, telefono: '123' }).expect(400)
  assert.match(respuesta.body.error, /10 dígitos/)
})

test('03 | Crear una cita y consultar el nombre del cliente (201)', async () => {
  const creada = await api.post('/api/citas').send(cita).expect(201)
  assert.equal(creada.body.nombre, cliente.nombre)
  assert.equal(creada.body.hora, '10:00')
  console.log('POST /api/citas', creada.status, JSON.stringify(creada.body))
})

test('04 | Impedir una segunda reserva en el mismo turno (409)', async () => {
  await api.post('/api/citas').send(cita).expect(201)
  const segunda = await api.post('/api/citas').send(cita).expect(409)
  assert.match(segunda.body.error, /ocupado/)
  const lista = await api.get('/api/citas').expect(200)
  assert.equal(lista.body.length, 1)
  console.log('POST /api/citas', segunda.status, JSON.stringify(segunda.body))
})

test('05 | Reprogramar una cita y después eliminarla', async () => {
  const creada = await api.post('/api/citas').send(cita).expect(201)
  const ruta = '/api/citas/' + creada.body.id
  await api.put(ruta).send({ ...cita, hora: '11:00' }).expect(200)
  const editada = await api.get(ruta).expect(200)
  assert.equal(editada.body.hora, '11:00')
  await api.delete(ruta).expect(200)
  await api.get(ruta).expect(404)
})

test('06 | Proteger al cliente con una cita asociada (409)', async () => {
  await api.post('/api/citas').send(cita).expect(201)
  await api.delete('/api/clientes/' + cita.clienteId).expect(409)
  await api.get('/api/clientes/' + cita.clienteId).expect(200)
})

test('07 | Rechazar una cita sin cliente existente (400)', async () => {
  await api.post('/api/citas').send({ ...cita, clienteId: 999 }).expect(400)
})

test('08 | Rechazar días imposibles, fechas pasadas y medias horas (400)', async () => {
  await api.post('/api/citas').send({ ...cita, fecha: '2099-02-30' }).expect(400)
  await api.post('/api/citas').send({ ...cita, fecha: '2000-01-01' }).expect(400)
  await api.post('/api/citas').send({ ...cita, hora: '10:30' }).expect(400)
})

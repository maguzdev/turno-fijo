const express = require('express')
const app = express()

app.use(express.json())
app.use(express.static('public'))
// Servimos Vue desde el equipo para poder hacer la demostración sin internet.
app.get('/vue.js', (req, res) => {
  res.sendFile(__dirname + '/node_modules/vue/dist/vue.global.prod.js')
})

app.use('/api/clientes', require('./clientes'))
app.use('/api/citas', require('./citas'))

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }))

// Respondemos en JSON incluso si el navegador envía un cuerpo mal formado.
app.use((error, req, res, next) => {
  if (error.status === 400) return res.status(400).json({ error: 'JSON inválido.' })
  console.error(error)
  res.status(500).json({ error: 'No se pudo completar la operación.' })
})

// Supertest importa la aplicación sin dejar un puerto abierto.
if (require.main === module) {
  app.listen(3000, '127.0.0.1', () => console.log('Abre http://127.0.0.1:3000'))
}
module.exports = app

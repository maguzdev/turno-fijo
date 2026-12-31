// Todas las vistas usan esta función para comunicarse con Express.
async function pedir(ruta, metodo = 'GET', datos) {
  const respuesta = await fetch('/api/' + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  })
  const resultado = await respuesta.json()
  if (!respuesta.ok) throw new Error(resultado.error)
  return resultado
}

# Turno Fijo

Agenda local para una barbería de una sola silla. El barbero registra clientes, reserva turnos de una hora y puede reprogramarlos o cancelarlos. Proyecto individual de Desarrollo Web.

## Diseño

El navegador (Vue) envía peticiones HTTP a Express (Node.js). El servidor valida los datos, consulta SQLite y responde en JSON. Las pruebas usan el ejecutor de Node.js y Supertest.

- **Inicio** muestra los próximos tres turnos. Pulsa un indicador para abrir su lista o una barra para seleccionar el día. Las flechas permiten cambiar la fecha. Pulsa una hora libre para empezar la reserva.
- **Agenda** permite consultar, editar y cancelar las citas.
- **Nueva cita** permite escoger cliente, servicio, fecha y hora.
- **Clientes** permite registrar, buscar, corregir y eliminar clientes.

Un cliente puede tener muchas citas. Cada cita pertenece a un solo cliente. La combinación de fecha y hora debe ser única. Para eliminar un cliente primero hay que eliminar sus citas.

## Cómo iniciar

Instala Node.js 24 o superior con npm. En la carpeta que contiene `package.json`, ejecuta lo siguiente.

```sh
npm ci
npm start
```

Abre [Turno Fijo](http://127.0.0.1:3000). La primera ejecución crea `agenda.db` a partir de `tablas.sql`. Solo necesitas internet para instalar las dependencias. Detén el servidor con Ctrl+C.

1. En **Clientes**, registra a Alex Gil con el teléfono ficticio 3000000000.
2. En **Nueva cita**, escoge a Alex, un corte y una fecha futura a las 10:00.
3. En **Agenda**, mueve el turno a las 11:00. Recarga y revisa el cambio.
4. En otra terminal de la misma carpeta, usa `npm run agenda` para ver las filas guardadas en SQLite.
5. Intenta eliminar a Alex. Después elimina su cita y vuelve a intentarlo.

Es un ejercicio local sin inicio de sesión. Utiliza datos ficticios. El navegador y el servidor usan la hora del equipo. Se admiten turnos de una hora que empiezan entre las 09:00 y las 17:00, todos los días.

El gráfico de barras cuenta las citas de hoy y de los seis días siguientes. El anillo muestra la ocupación de la fecha elegida. Si hay tres reservas entre los nueve turnos, el porcentaje es 33 %. El violeta identifica los turnos reservados, el turquesa los que siguen libres y el gris las horas que pasaron sin reserva. Vue calcula los valores y CSS dibuja ambos gráficos.

## Cómo leer el código

| Archivo | Función |
| --- | --- |
| `public/index.html` y `estilos.css` | Vistas, formularios y estilos con Tailwind CSS |
| `public/app.js` | Datos de Vue, filtros, acciones y componentes de turno y horario |
| `public/api.js` | Peticiones con fetch y lectura del JSON |
| `servidor.js` | Inicio de Express, archivos públicos, rutas y errores |
| `clientes.js` y `citas.js` | Validaciones y operaciones sobre cada recurso |
| `db.js` y `tablas.sql` | Conexión y estructura de las tablas |
| `ver-agenda.js` | Consulta de las citas en modo de lectura |
| `pruebas.test.js` | Ocho pruebas de integración |

## Estilos

Tailwind CSS está instalado como dependencia de desarrollo. Las clases de las vistas controlan la distribución y los espacios. El archivo `estilos.css` de la raíz define los colores y estilos compartidos.

Si modificas estilos o clases, ejecuta `npm run css` y recarga el navegador. El resultado se guarda en `public/estilos.css`. Este archivo se genera automáticamente y ya está incluido para poder usar la aplicación sin compilar.

## API

Las respuestas se envían en JSON. Reemplaza `:id` por el número de registro. Para crear y editar envía todos los campos con `Content-Type: application/json`.

| Método | Clientes | Citas | Respuesta exitosa |
| --- | --- | --- | --- |
| GET | /api/clientes | /api/citas | 200, lista |
| GET | /api/clientes/:id | /api/citas/:id | 200, un registro |
| POST | /api/clientes | /api/citas | 201, registro con id |
| PUT | /api/clientes/:id | /api/citas/:id | 200, registro actualizado |
| DELETE | /api/clientes/:id | /api/citas/:id | 200, mensaje |

**Cliente**. El nombre debe tener entre 2 y 60 caracteres y el teléfono debe ser texto de 10 dígitos.

```json
{"nombre":"Alex Gil","telefono":"3000000000"}
```

**Cita**. Usa el identificador que devolvió el servidor, una fecha futura y un servicio del catálogo (Corte, Barba o Corte y barba). Las consultas incluyen el nombre y el teléfono mediante una unión de tablas.

```json
{"clienteId":1,"servicio":"Corte","fecha":"2099-01-15","hora":"10:00"}
```

Los errores tienen el formato `{"error":"Ese turno ya está ocupado. Elige otra hora."}`. El código 400 indica datos inválidos, 404 un recurso inexistente, 409 un horario ocupado o un cliente con citas y 500 un fallo interno.

## Pruebas

Ejecuta `npm test` en la carpeta del proyecto. Supertest llama a Express con una base SQLite temporal en memoria. Cada caso empieza con un cliente y ninguna cita. Se comprueban respuestas HTTP, campos JSON, cambios guardados y rechazos. La salida muestra ejemplos de creación (201) y conflicto (409). El resultado esperado es ocho pruebas aprobadas y cero fallos.

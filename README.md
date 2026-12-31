# Turno Fijo

Agenda local para una barbería de una sola silla. El barbero registra clientes, reserva turnos de una hora y puede reprogramarlos o cancelarlos. Proyecto individual de Desarrollo Web.

## Diseño

El navegador (Vue) envía peticiones HTTP a Express (Node.js). El servidor valida los datos, consulta SQLite y responde en JSON. Las pruebas usan el ejecutor de Node.js y Supertest.

- **Inicio** muestra un resumen de la agenda.
- **Agenda** permite consultar, editar y cancelar las citas.
- **Nueva cita** permite escoger cliente, servicio, fecha y hora.
- **Clientes** permite registrar, buscar, corregir y eliminar clientes.

Un cliente puede tener muchas citas. Cada cita pertenece a un solo cliente. La combinación de fecha y hora debe ser única. Para eliminar un cliente primero hay que eliminar sus citas.

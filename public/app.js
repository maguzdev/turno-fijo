// La fecha local evita que el día cambie antes de medianoche en Colombia.
function fechaLocal() {
  const ahora = new Date()
  return ahora.getFullYear() + '-' + String(ahora.getMonth() + 1).padStart(2, '0')
    + '-' + String(ahora.getDate()).padStart(2, '0')
}

function fechaLarga(fecha) {
  return new Date(fecha + 'T12:00').toLocaleDateString('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
}

const app = Vue.createApp({
  data() {
    return {
      vista: 'Inicio', clientes: [], citas: [], cliente: {}, cita: {},
      hoy: fechaLocal(), ahora: Date.now(), filtro: '', busqueda: '',
      aviso: '', error: '',
      horas: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
    }
  },

  // Vue vuelve a calcular estas listas cuando cambian los datos o los filtros.
  computed: {
    citasHoy() {
      return this.citas.filter(c => c.fecha === this.hoy)
    },
    proximas() {
      return this.citas.filter(c => new Date(c.fecha + 'T' + c.hora) > this.ahora)
    },
    visibles() {
      return this.citas.filter(c => !this.filtro || c.fecha === this.filtro)
    },
    ocupadas() {
      return this.citas.filter(c => c.fecha === this.cita.fecha && c.id !== this.cita.id)
        .map(c => c.hora)
    },
    horasDelDia() {
      return this.horas.filter(hora => new Date(this.cita.fecha + 'T' + hora) > this.ahora)
    },
    encontrados() {
      return this.clientes.filter(c => c.nombre.toLowerCase().includes(this.busqueda.toLowerCase()))
    }
  },

  mounted() {
    this.cargar()
    setInterval(() => {
      this.ahora = Date.now()
      this.hoy = fechaLocal()
    }, 60000)
  },

  methods: {
    fechaLarga,
    async cargar() {
      try {
        this.clientes = await pedir('clientes')
        this.citas = await pedir('citas')
      } catch (error) {
        this.error = 'No se pudo cargar la agenda. Revisa el servidor y recarga la página.'
      }
    },

    ir(vista, registro) {
      this.vista = vista
      this.error = this.aviso = this.busqueda = this.filtro = ''
      // Una copia permite cancelar la edición sin cambiar los datos de la lista.
      if (vista === 'Clientes') this.cliente = { ...registro }
      if (vista === 'Nueva cita') {
        this.cita = registro ? { ...registro } : { clienteId: '', servicio: 'Corte', fecha: this.hoy, hora: '' }
      }
      window.scrollTo(0, 0)
    },

    async guardar(tipo, datos) {
      this.aviso = this.error = ''
      if (tipo === 'citas') {
        const inicio = new Date(datos.fecha + 'T' + datos.hora)
        if (inicio <= new Date() || this.ocupadas.includes(datos.hora)) {
          this.error = 'Selecciona un turno futuro que esté libre.'
          return
        }
      }
      try {
        // Si ya tiene identificador, actualizamos. Si es nuevo, lo creamos.
        if (datos.id) await pedir(tipo + '/' + datos.id, 'PUT', datos)
        else await pedir(tipo, 'POST', datos)
        this.ir(tipo === 'clientes' ? 'Clientes' : 'Agenda')
        this.aviso = tipo === 'clientes' ? 'Cliente guardado.' : 'Cita guardada.'
        await this.cargar()
      } catch (error) {
        this.error = error.message
        await this.cargar()
      }
    },

    async eliminar(tipo, registro) {
      if (!confirm('¿Eliminar el registro de ' + registro.nombre + '?')) return
      this.error = this.aviso = ''
      try {
        const resultado = await pedir(tipo + '/' + registro.id, 'DELETE')
        if (tipo === 'clientes') this.cliente = {}
        this.aviso = resultado.mensaje
        await this.cargar()
      } catch (error) {
        this.error = error.message
      }
      window.scrollTo(0, 0)
    }
  }
})

// En Agenda, el espacio <slot> recibe los botones de editar y eliminar.
app.component('turno', {
  props: ['cita'],
  methods: { fechaLarga },
  template: `<article>
    <b>{{ cita.hora }}</b>
    <div><strong>{{ cita.nombre }}</strong><span>{{ fechaLarga(cita.fecha) }}</span></div>
    <span>{{ cita.servicio }}</span>
    <div v-if="$slots.default"><slot></slot></div>
  </article>`
})

app.mount('#app')

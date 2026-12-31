// La fecha local evita que el día cambie antes de medianoche en Colombia.
function fechaLocal(ahora = new Date()) {
  return ahora.getFullYear() + '-' + String(ahora.getMonth() + 1).padStart(2, '0')
    + '-' + String(ahora.getDate()).padStart(2, '0')
}

function fechaLarga(fecha, incluirAnio = true) {
  return new Date(fecha + 'T12:00').toLocaleDateString('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: incluirAnio ? 'numeric' : undefined
  })
}

function moverDia(fecha, dias) {
  const dia = new Date(fecha + 'T12:00')
  dia.setDate(dia.getDate() + dias)
  return fechaLocal(dia)
}

const app = Vue.createApp({
  data() {
    return {
      vista: 'Inicio', clientes: [], citas: [], cliente: {}, cita: {},
      hoy: fechaLocal(), ahora: Date.now(), filtro: '', busqueda: '',
      aviso: '', error: '', volverACita: false,
      // Después del último turno, ofrecemos mañana como primera opción.
      dia: new Date().getHours() >= 17 ? moverDia(fechaLocal(), 1) : fechaLocal()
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
    encontrados() {
      return this.clientes.filter(c => c.nombre.toLowerCase().includes(this.busqueda.toLowerCase()))
    }
  },

  mounted() {
    this.cargar()
    setInterval(() => {
      this.ahora = Date.now()
      this.hoy = fechaLocal()
      if (this.dia < this.hoy) this.dia = this.hoy
    }, 60000)
  },

  methods: {
    fechaLarga,
    moverDia,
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
      this.volverACita = false
      this.error = this.aviso = this.busqueda = this.filtro = ''
      // Una copia permite cancelar la edición sin cambiar los datos de la lista.
      if (vista === 'Clientes') this.cliente = { ...registro }
      if (vista === 'Nueva cita') {
        this.cita = registro ? { ...registro } : { clienteId: '', servicio: 'Corte', fecha: this.dia, hora: '' }
      }
      window.scrollTo(0, 0)
    },

    reservar(hora) {
      this.ir('Nueva cita')
      this.cita.hora = hora
    },

    registrarParaCita() {
      this.ir('Clientes')
      this.volverACita = true
    },

    async guardar(tipo, datos) {
      this.aviso = this.error = ''
      if (tipo === 'citas') {
        const inicio = new Date(datos.fecha + 'T' + datos.hora)
        if (!datos.hora || inicio <= new Date()) {
          this.error = 'Selecciona un turno futuro que esté libre.'
          return
        }
      }
      try {
        // Si ya tiene identificador, actualizamos. Si es nuevo, lo creamos.
        let resultado
        if (datos.id) resultado = await pedir(tipo + '/' + datos.id, 'PUT', datos)
        else resultado = await pedir(tipo, 'POST', datos)
        // Al crear un cliente desde la reserva, conservamos la hora elegida.
        if (this.volverACita) {
          this.cita.clienteId = resultado.id
          this.ir('Nueva cita', this.cita)
        } else {
          this.ir(tipo === 'clientes' ? 'Clientes' : 'Agenda')
        }
        this.aviso = tipo === 'clientes' ? 'Cliente guardado.' : 'Cita guardada.'
        await this.cargar()
      } catch (error) {
        this.error = error.message
        if (tipo === 'citas') this.cita.hora = ''
        window.scrollTo(0, 0)
        await this.cargar()
      }
    },

    async eliminar(tipo, registro) {
      const detalle = tipo === 'citas' ? 'la cita de ' + registro.nombre + ' a las ' + registro.hora : 'a ' + registro.nombre
      if (!confirm('¿Eliminar ' + detalle + '?')) return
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
  template: `<article class="registro">
    <time class="font-mono text-xl font-bold tracking-tight sm:text-2xl">{{ cita.hora }}</time>
    <div class="min-w-0 flex-1">
      <strong>{{ cita.nombre }}</strong>
      <span class="text-sm text-muted"> · {{ cita.servicio }}</span>
      <p class="mt-1 text-sm capitalize-first text-muted">{{ fechaLarga(cita.fecha) }}</p>
    </div>
    <slot></slot>
  </article>`
})

// Inicio y Nueva cita comparten los mismos horarios y reglas de disponibilidad.
app.component('horario', {
  props: ['fecha', 'citas', 'ahora', 'seleccion', 'id'],
  data() {
    return { horas: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'] }
  },
  methods: {
    bloqueada(hora) {
      if (!this.fecha || new Date(this.fecha + 'T' + hora) <= this.ahora) return true
      return this.citas.some(c => c.fecha === this.fecha && c.hora === hora && c.id !== this.id)
    }
  },
  template: `<div class="grid grid-cols-3 gap-2">
    <button type="button" v-for="hora in horas" :key="hora" class="hora"
            :disabled="bloqueada(hora)" :aria-pressed="seleccion === hora"
            @click="$emit('elegir', hora)">{{ hora }}</button>
    <p v-if="horas.every(bloqueada)" class="col-span-3 text-sm">Elige otra fecha para ver más horarios.</p>
  </div>`
})

app.mount('#app')

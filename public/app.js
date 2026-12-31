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

// Un solo horario alimenta los botones y los gráficos.
const horas = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']

function disponible(fecha, hora, citas, ahora, id) {
  if (!fecha || new Date(fecha + 'T' + hora) <= ahora) return false
  return !citas.some(c => c.fecha === fecha && c.hora === hora && c.id !== id)
}

const app = Vue.createApp({
  data() {
    return {
      vista: 'Inicio', clientes: [], citas: [], cliente: {}, cita: {},
      hoy: fechaLocal(), ahora: Date.now(), filtro: '', busqueda: '',
      aviso: '', error: '', volverACita: false, soloProximas: false,
      // Después del último turno, ofrecemos mañana como primera opción.
      dia: new Date().getHours() >= 17 ? moverDia(fechaLocal(), 1) : fechaLocal()
    }
  },

  // Vue vuelve a calcular estas listas cuando cambian los datos o los filtros.
  computed: {
    titulo() {
      if (this.vista === 'Nueva cita' && this.cita.id) return 'Editar cita'
      return this.vista
    },
    semana() {
      const dias = []
      for (let i = 0; i < 7; i++) {
        const fecha = moverDia(this.hoy, i)
        const total = this.citas.filter(c => c.fecha === fecha).length
        const etiqueta = new Date(fecha + 'T12:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric' })
        dias.push({ fecha, total, etiqueta })
      }
      return dias
    },
    reservadas() {
      return this.citas.filter(c => c.fecha === this.dia).length
    },
    libres() {
      return horas.filter(h => disponible(this.dia, h, this.citas, this.ahora)).length
    },
    pasadas() {
      return horas.length - this.libres - this.reservadas
    },
    porcentaje() {
      return Math.round(this.reservadas * 100 / horas.length)
    },
    finDisponibles() {
      return (this.reservadas + this.libres) * 100 / horas.length
    },
    citasHoy() {
      return this.citas.filter(c => c.fecha === this.hoy)
    },
    proximas() {
      return this.citas.filter(c => new Date(c.fecha + 'T' + c.hora) > this.ahora)
    },
    visibles() {
      if (this.soloProximas) return this.proximas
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
      this.soloProximas = false
      this.error = this.aviso = this.busqueda = this.filtro = ''
      // Una copia permite cancelar la edición sin cambiar los datos de la lista.
      if (vista === 'Clientes') this.cliente = { ...registro }
      if (vista === 'Nueva cita') {
        this.cita = registro ? { ...registro } : { clienteId: '', servicio: 'Corte', fecha: this.dia, hora: '' }
      }
      window.scrollTo(0, 0)
    },

    verAgenda(filtro) {
      this.ir('Agenda')
      if (filtro === 'pendientes') this.soloProximas = true
      else this.filtro = filtro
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

// Los iconos se dibujan en el navegador y funcionan sin internet.
app.component('icono', {
  props: ['tipo'],
  template: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <path v-if="tipo === 'Inicio'" d="M3 10L12 3L21 10V21H15V14H9V21H3Z"/>
    <g v-if="tipo === 'Agenda'"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3V7M17 3V7M3 10H21M8 15H11"/></g>
    <g v-if="tipo === 'Reloj'"><circle cx="12" cy="12" r="9"/><path d="M12 7V12L15 14"/></g>
    <g v-if="tipo === 'Clientes'"><circle cx="9" cy="8" r="4"/><path d="M2 20Q2 15 9 15T16 20M16 4Q22 8 16 12M18 15Q22 16 22 20"/></g>
  </svg>`
})

// En Agenda, el espacio <slot> recibe los botones de editar y eliminar.
app.component('turno', {
  props: ['cita'],
  methods: { fechaLarga },
  template: `<article class="registro">
    <time>{{ cita.hora }}</time>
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
    return { horas }
  },
  methods: {
    bloqueada(hora) {
      return !disponible(this.fecha, hora, this.citas, this.ahora, this.id)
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

import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Acceso } from '../acceso/acceso';
import { Autenticacion } from '../../servicios/autenticacion';
import { Permisos } from '../../servicios/permisos';
import { Profesionales, type Profesional } from '../../servicios/profesionales';
import { Horarios } from '../../servicios/horarios';
import { Reservas, type Ocupacion, type ReservaGuardada } from '../../servicios/reservas';
import { Tratamientos, type Tratamiento } from '../../servicios/tratamientos';
import { CategoriasServicio, type CategoriaServicio } from '../../servicios/categorias-servicio';
import { efectosPestanas } from './datos-catalogo';

interface HorarioFecha {
  profesionalId: string; fecha: string; franjas: { inicio: number; fin: number }[];
}
@Component({
  selector: 'app-catalogo', imports: [RouterLink, Acceso],
  templateUrl: './catalogo.html', styleUrl: './catalogo.css'
})
export class Catalogo {
  nombreCentro = 'Estética Ámbar';
  clienteNombre = signal('');
  autenticacion = inject(Autenticacion);
  permisos = inject(Permisos);
  reservas = inject(Reservas);
  equipo = inject(Profesionales);
  tratamientos = inject(Tratamientos);
  private categoriasServicio = inject(CategoriasServicio);
  private horariosServicio = inject(Horarios);
  private destroyRef = inject(DestroyRef);
  ventanaAcceso = viewChild.required<ElementRef<HTMLDialogElement>>('ventanaAcceso');
  categoriasRegistradas = signal<CategoriaServicio[]>([]);
  listaCategorias = computed(() => this.categoriasRegistradas().filter(c => c.activo));
  listaServicios = signal<Tratamiento[]>([]);
  listaEfectos = Object.entries(efectosPestanas).map(([id, nombre]) => ({ id, nombre }));
  categoriaSeleccionada = signal('manicura');
  servicioSeleccionado = signal<string | null>(null);
  fechaSeleccionada = signal('');
  horaSeleccionada = signal<number | null>(null);
  efectoSeleccionado = signal('natural');
  profesionalSeleccionada = signal('');
  profesionales = signal<Profesional[]>([]);
  cargandoEquipo = signal(true); errorEquipo = signal('');
  cargandoServicios = signal(true); errorServicios = signal('');
  cargandoCategorias = signal(true); errorCategorias = signal('');
  citasConfirmadas = signal<ReservaGuardada[]>([]);
  cargandoCitas = signal(false); errorCitas = signal('');
  ocupacionesPersistidas = signal<Ocupacion[]>([]);
  cargandoDisponibilidad = signal(false); errorDisponibilidad = signal('');
  horariosDeFecha = signal<HorarioFecha[]>([]);
  cargandoHorarios = signal(false); errorHorarios = signal('');
  cancelandoId = signal<string | null>(null); mensajeCancelacion = signal('');
  guardandoReserva = signal(false); mensajeReserva = signal('');
  private formatoFecha = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' });
  fechaMinima = this.formatoFecha.format(new Date());
  private franjasPorDefecto = [{ inicio: 540, fin: 780 }, { inicio: 840, fin: 1080 }];
  categoriaActual = computed(() => this.listaCategorias().find(c => c.id === this.categoriaSeleccionada()) ?? {
    id: '', nombre: 'Servicios', descripcion: 'Todavía no hay categorías activas.',
    imagen: 'imagenes/estudio.webp', textoAlternativo: 'Centro de estética', activo: false
  });
  serviciosFiltrados = computed(() => this.listaServicios().filter(s =>
    s.activo && s.categoria === this.categoriaActual().id
  ));
  servicioActual = computed(() => this.serviciosFiltrados().find(s => s.id === this.servicioSeleccionado()));
  profesionalesDisponibles = computed(() => {
    const servicio = this.servicioActual();
    if (!servicio || !this.fechaSeleccionada() || this.cargandoEquipo() || this.errorEquipo()) return [];
    return this.profesionales().filter(p => p.activo && p.categorias.includes(servicio.categoria) && this.calcularHorarios(p.id).length > 0);
  });
  profesionalActual = computed(() => this.profesionalesDisponibles().find(p => p.id === this.profesionalSeleccionada()));
  horariosDisponibles = computed(() => {
    const p = this.profesionalActual(); return p ? this.calcularHorarios(p.id) : [];
  });
  resumenCita = computed(() => {
    const servicio = this.servicioActual(), hora = this.horaSeleccionada();
    if (!servicio || hora === null || !this.horariosDisponibles().includes(hora)) return null;
    return { inicio: this.formatearHora(hora), fin: this.formatearHora(hora + servicio.duracion), efecto: servicio.permiteEfecto ? efectosPestanas[this.efectoSeleccionado()] : '' };
  });

  constructor() {
    this.destroyRef.onDestroy(this.categoriasServicio.escuchar(datos => {
      this.categoriasRegistradas.set(datos); this.cargandoCategorias.set(false); this.errorCategorias.set('');
      const activas = datos.filter(c => c.activo);
      if (!activas.some(c => c.id === this.categoriaSeleccionada())) this.seleccionarCategoria(activas[0]?.id ?? '');
    }, () => {
      this.categoriasRegistradas.set([]); this.cargandoCategorias.set(false); this.errorCategorias.set('No se pudieron cargar las categorías.');
    }));
    this.destroyRef.onDestroy(this.tratamientos.escuchar(datos => {
      this.listaServicios.set(datos); this.cargandoServicios.set(false); this.errorServicios.set('');
    }, () => {
      this.listaServicios.set([]); this.cargandoServicios.set(false); this.errorServicios.set('No se pudieron cargar los tratamientos.');
    }));
    this.destroyRef.onDestroy(this.equipo.escuchar(personas => {
      this.profesionales.set(personas); this.cargandoEquipo.set(false); this.errorEquipo.set('');
    }, () => {
      this.profesionales.set([]); this.cargandoEquipo.set(false); this.errorEquipo.set('No se pudo cargar el equipo.');
    }));
    effect(onCleanup => {
      const clienteId = this.autenticacion.usuario()?.uid;
      this.citasConfirmadas.set([]); this.errorCitas.set(''); this.cargandoCitas.set(!!clienteId);
      if (!clienteId) return;
      let vigente = true;
      const parar = this.reservas.escucharMisReservas(clienteId, citas => {
        if (!vigente || this.autenticacion.usuario()?.uid !== clienteId) return;
        this.citasConfirmadas.set(citas); this.cargandoCitas.set(false);
      }, () => {
        if (!vigente || this.autenticacion.usuario()?.uid !== clienteId) return;
        this.citasConfirmadas.set([]); this.cargandoCitas.set(false); this.errorCitas.set('No se pudieron cargar tus citas.');
      });
      onCleanup(() => { vigente = false; parar(); });
    });
    effect(onCleanup => {
      const fecha = this.fechaSeleccionada();
      this.ocupacionesPersistidas.set([]); this.errorDisponibilidad.set(''); this.cargandoDisponibilidad.set(!!fecha);
      if (!fecha) return;
      let vigente = true;
      const parar = this.reservas.escucharDisponibilidad(fecha, ocupaciones => {
        if (!vigente || this.fechaSeleccionada() !== fecha) return;
        this.ocupacionesPersistidas.set(ocupaciones); this.cargandoDisponibilidad.set(false);
      }, () => {
        if (!vigente || this.fechaSeleccionada() !== fecha) return;
        this.ocupacionesPersistidas.set([]); this.cargandoDisponibilidad.set(false); this.errorDisponibilidad.set('No se pudo consultar la disponibilidad.');
      });
      onCleanup(() => { vigente = false; parar(); });
    });
    effect(onCleanup => {
      const fecha = this.fechaSeleccionada();
      this.horariosDeFecha.set([]); this.errorHorarios.set(''); this.cargandoHorarios.set(!!fecha);
      if (!fecha) return;
      let vigente = true;
      const parar = this.horariosServicio.escucharFecha(fecha, horarios => {
        if (!vigente || this.fechaSeleccionada() !== fecha) return;
        this.horariosDeFecha.set(horarios); this.cargandoHorarios.set(false);
      }, () => {
        if (!vigente || this.fechaSeleccionada() !== fecha) return;
        this.horariosDeFecha.set([]); this.cargandoHorarios.set(false); this.errorHorarios.set('No se pudieron consultar los horarios de atención.');
      });
      onCleanup(() => { vigente = false; parar(); });
    });
  }
  accesoCompletado(): void {
    this.ventanaAcceso().nativeElement.close();
    this.mensajeReserva.set('Sesión iniciada. Revisa tu selección y confirma la cita.');
  }
  seleccionarCategoria(id: string): void {
    this.categoriaSeleccionada.set(id); this.servicioSeleccionado.set(null); this.profesionalSeleccionada.set('');
    this.horaSeleccionada.set(null); this.efectoSeleccionado.set('natural'); this.mensajeReserva.set('');
  }
  seleccionarServicio(id: string): void {
    this.servicioSeleccionado.set(id); this.profesionalSeleccionada.set(''); this.horaSeleccionada.set(null);
    this.efectoSeleccionado.set('natural'); this.mensajeReserva.set('');
  }
  seleccionarFecha(fecha: string): void {
    if (fecha !== this.fechaSeleccionada()) {
      this.cargandoDisponibilidad.set(!!fecha); this.cargandoHorarios.set(!!fecha);
      this.ocupacionesPersistidas.set([]); this.horariosDeFecha.set([]);
      this.errorDisponibilidad.set(''); this.errorHorarios.set('');
    }
    this.fechaSeleccionada.set(fecha); this.profesionalSeleccionada.set(''); this.horaSeleccionada.set(null); this.mensajeReserva.set('');
  }
  seleccionarProfesional(id: string): void { this.profesionalSeleccionada.set(id); this.horaSeleccionada.set(null); this.mensajeReserva.set(''); }
  formatearHora(minutos: number): string {
    return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
  }
  imagenCategoriaError(evento: Event): void {
    const img = evento.target as HTMLImageElement;
    if (img.getAttribute('src') !== 'imagenes/estudio.webp') img.src = 'imagenes/estudio.webp';
  }
  calcularHorarios(profesionalId: string): number[] {
    const servicio = this.servicioActual(), fecha = this.fechaSeleccionada();
    const profesional = this.profesionales().find(p => p.id === profesionalId);
    if (this.cargandoEquipo() || this.errorEquipo() || this.cargandoDisponibilidad() || this.errorDisponibilidad()
      || this.cargandoHorarios() || this.errorHorarios() || !servicio || !fecha
      || fecha < this.formatoFecha.format(new Date()) || !profesional || !profesional.activo
      || !profesional.categorias.includes(servicio.categoria)) return [];
    const ocupaciones = this.ocupacionesPersistidas().filter(c => c.fecha === fecha && c.profesionalId === profesionalId && c.estado !== 'CANCELADA');
    const horario = this.horariosDeFecha().find(h => h.profesionalId === profesionalId && h.fecha === fecha);
    const franjas = horario ? horario.franjas : this.franjasPorDefecto;
    const resultado: number[] = [];
    for (const franja of franjas) {
      for (let inicio = franja.inicio; inicio + servicio.duracion <= franja.fin; inicio += 15) {
        const fin = inicio + servicio.duracion;
        if (!ocupaciones.some(c => inicio < c.fin && fin > c.inicio)
          && new Date(`${fecha}T${this.formatearHora(inicio)}:00-05:00`).getTime() > Date.now()) resultado.push(inicio);
      }
    }
    return [...new Set(resultado)].sort((a, b) => a - b);
  }
  async confirmarCita(): Promise<void> {
    if (this.guardandoReserva()) return;
    if (this.autenticacion.cargandoSesion()) { this.mensajeReserva.set('Espera mientras se comprueba la sesión.'); return; }
    const usuario = this.autenticacion.usuario();
    if (!usuario) { this.mensajeReserva.set(''); this.ventanaAcceso().nativeElement.showModal(); return; }
    const servicio = this.servicioActual(), profesional = this.profesionalActual(), hora = this.horaSeleccionada(), fecha = this.fechaSeleccionada();
    if (!servicio || !profesional || !fecha || hora === null) { this.mensajeReserva.set('Selecciona tratamiento, fecha, profesional y hora.'); return; }
    if (!this.calcularHorarios(profesional.id).includes(hora)) { this.horaSeleccionada.set(null); this.mensajeReserva.set('Ese horario ya no está disponible. Elige otro.'); return; }
    this.guardandoReserva.set(true); this.mensajeReserva.set('Guardando tu cita…');
    try {
      const vigente = await this.tratamientos.validarParaReserva(servicio.id);
      if (vigente.duracion !== servicio.duracion || vigente.categoria !== servicio.categoria) throw new Error('El servicio cambió. Vuelve a seleccionarlo.');
      const cita = await this.reservas.guardar({
        clienteNombre: this.clienteNombre().trim(),
        servicioId: servicio.id, nombre: `${this.categoriaActual().nombre} · ${vigente.nombre}`,
        fecha, inicio: hora, fin: hora + vigente.duracion,
        efecto: vigente.permiteEfecto ? efectosPestanas[this.efectoSeleccionado()] : '',
        profesionalId: profesional.id, profesionalNombre: profesional.nombre
      });
      if (this.autenticacion.usuario()?.uid !== usuario.uid) return;
      this.mensajeReserva.set(`Cita guardada con ${cita.profesionalNombre}, el ${cita.fecha}, de ${this.formatearHora(cita.inicio)} a ${this.formatearHora(cita.fin)}.`);
      this.horaSeleccionada.set(null); this.profesionalSeleccionada.set('');
    } catch (e: unknown) {
      if (this.autenticacion.usuario()?.uid === usuario.uid) this.mensajeReserva.set(e instanceof Error ? e.message : 'No se pudo guardar la cita.');
    } finally { this.guardandoReserva.set(false); }
  }
  puedeCancelar(cita: ReservaGuardada): boolean {
    return cita.clienteId === this.autenticacion.usuario()?.uid && cita.estado === 'CONFIRMADA'
      && new Date(`${cita.fecha}T${this.formatearHora(cita.inicio)}:00-05:00`).getTime() > Date.now();
  }
  async cancelarCita(cita: ReservaGuardada): Promise<void> {
    if (this.cancelandoId()) return;
    if (!this.puedeCancelar(cita)) { this.mensajeCancelacion.set('Solo puedes cancelar tus citas confirmadas antes de su inicio.'); return; }
    const uid = this.autenticacion.usuario()?.uid;
    this.cancelandoId.set(cita.id); this.mensajeCancelacion.set('');
    try {
      await this.reservas.cancelar(cita.id);
      if (this.autenticacion.usuario()?.uid === uid) this.mensajeCancelacion.set('Cita cancelada. El horario vuelve a estar disponible.');
    } catch (e: unknown) {
      if (this.autenticacion.usuario()?.uid === uid) this.mensajeCancelacion.set(e instanceof Error ? e.message : 'No se pudo cancelar.');
    } finally { this.cancelandoId.set(null); }
  }
  async cerrarSesion(): Promise<void> {
    try {
      await this.autenticacion.cerrarSesion(); this.citasConfirmadas.set([]); this.profesionalSeleccionada.set('');
      this.horaSeleccionada.set(null); this.mensajeReserva.set(''); this.mensajeCancelacion.set('');
    } catch { this.mensajeReserva.set('No se pudo cerrar la sesión. Inténtalo nuevamente.'); }
  }
}

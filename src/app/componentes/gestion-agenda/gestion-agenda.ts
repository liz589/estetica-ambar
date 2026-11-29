import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AgendaAdministrativa, type CitaAgenda } from '../../servicios/agenda-administrativa';
@Component({
  selector: 'app-gestion-agenda', imports: [FormsModule],
  templateUrl: './gestion-agenda.html', styleUrl: './gestion-agenda.css'
})
export class GestionAgenda {
  private agenda = inject(AgendaAdministrativa);
  fecha = signal(new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' }).format(new Date()));
  estado = signal('TODAS');
  citas = signal<CitaAgenda[]>([]);
  cargando = signal(true);
  procesando = signal<string | null>(null);
  pendiente = signal<{ cita: CitaAgenda; estado: 'CANCELADA' | 'ATENDIDA' } | null>(null);
  errorCarga = signal(''); error = signal(''); mensaje = signal('');
  filtradas = computed(() => this.citas().filter(cita => this.estado() === 'TODAS' || cita.estado === this.estado()));
  constructor() {
    effect(onCleanup => {
      const fecha = this.fecha();
      this.citas.set([]); this.errorCarga.set(''); this.cargando.set(!!fecha);
      this.pendiente.set(null); this.mensaje.set(''); this.error.set('');
      if (!fecha) return;
      let vigente = true;
      const parar = this.agenda.escucharFecha(fecha, citas => {
        if (!vigente) return;
        this.citas.set(citas); this.cargando.set(false);
      }, () => {
        if (!vigente) return;
        this.citas.set([]); this.cargando.set(false);
        this.errorCarga.set('No se pudo consultar la agenda. Revisa los permisos de administradora.');
      });
      onCleanup(() => { vigente = false; parar(); });
    });
  }
  hora(minutos: number): string { return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`; }
  puedeAtender(cita: CitaAgenda): boolean {
    return cita.estado === 'CONFIRMADA' && this.agenda.instante(cita.fecha, cita.fin) <= Date.now();
  }
  preparar(cita: CitaAgenda, estado: 'CANCELADA' | 'ATENDIDA'): void {
    this.error.set(''); this.mensaje.set(''); this.pendiente.set({ cita, estado });
  }
  async confirmar(): Promise<void> {
    const accion = this.pendiente();
    if (!accion || this.procesando()) return;
    this.procesando.set(accion.cita.id); this.error.set('');
    const fecha = this.fecha();
    try {
      await this.agenda.cambiarEstado(accion.cita.id, accion.estado);
      if (fecha === this.fecha()) this.mensaje.set(accion.estado === 'CANCELADA' ? 'Cita cancelada y horario liberado.' : 'Cita marcada como atendida.');
    } catch (e: unknown) {
      if (fecha === this.fecha()) this.error.set(e instanceof Error ? e.message : 'No se pudo cambiar el estado.');
    } finally { this.procesando.set(null); this.pendiente.set(null); }
  }
}

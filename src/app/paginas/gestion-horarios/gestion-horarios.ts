import {
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { FirebaseError } from 'firebase/app';

import {
  Profesionales,
  type Profesional
} from '../../servicios/profesionales';

import {
  Horarios,
  type Franja
} from '../../servicios/horarios';

@Component({
  selector: 'app-gestion-horarios',
  imports: [FormsModule],
  templateUrl: './gestion-horarios.html',
  styleUrl: './gestion-horarios.css'
})
export class GestionHorarios {
  private equipo = inject(Profesionales);
  private horarios = inject(Horarios);
  private destroyRef = inject(DestroyRef);

  personas = signal<Profesional[]>([]);
  cargando = signal(false);
  guardando = signal(false);

  mensaje = signal('');
  error = signal('');
  errorEquipo = signal('');
  errorCarga = signal('');

  profesionalId = '';
  fecha = '';

  sinAtencion = false;
  segundaFranja = true;

  inicio1 = '09:00';
  fin1 = '13:00';
  inicio2 = '14:00';
  fin2 = '18:00';

  fechaMinima = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Guayaquil'
  }).format(new Date());

  private dejarDeEscucharHorario?: () => void;

  constructor() {
    const dejarDeEscucharEquipo = this.equipo.escuchar(
      personas => {
        this.personas.set(personas.filter(persona => persona.activo));
        this.errorEquipo.set('');
      },
      () => {
        this.personas.set([]);
        this.errorEquipo.set('No se pudo cargar el equipo.');
      }
    );

    this.destroyRef.onDestroy(() => {
      dejarDeEscucharEquipo();
      this.dejarDeEscucharHorario?.();
    });
  }

  cargar(): void {
    this.dejarDeEscucharHorario?.();
    this.mensaje.set('');
    this.error.set('');
    this.errorCarga.set('');
    this.cargando.set(false);

    if (!this.profesionalId || !this.fecha) {
      return;
    }

    const profesionalId = this.profesionalId;
    const fecha = this.fecha;

    this.cargando.set(true);

    this.dejarDeEscucharHorario = this.horarios.escucharFecha(
      fecha,
      horarios => {
        if (
          this.profesionalId !== profesionalId ||
          this.fecha !== fecha
        ) {
          return;
        }

        const horario = horarios.find(
          elemento => elemento.profesionalId === profesionalId
        );

        this.sinAtencion = !!horario && horario.franjas.length === 0;
        this.segundaFranja = horario
          ? horario.franjas.length === 2
          : true;

        this.inicio1 = this.aHora(horario?.franjas[0]?.inicio ?? 540);
        this.fin1 = this.aHora(horario?.franjas[0]?.fin ?? 780);
        this.inicio2 = this.aHora(horario?.franjas[1]?.inicio ?? 840);
        this.fin2 = this.aHora(horario?.franjas[1]?.fin ?? 1080);

        this.cargando.set(false);

        if (!horario) {
          this.mensaje.set(
            'Se aplica el horario habitual: 09:00–13:00 y 14:00–18:00. ' +
            'Guarda únicamente si necesitas configurar una excepción.'
          );
        }
      },
      () => {
        this.cargando.set(false);
        this.errorCarga.set(
          'No se pudo consultar el horario. Vuelve a seleccionar la fecha.'
        );
      }
    );
  }

  private aHora(minutos: number): string {
    return (
      `${String(Math.floor(minutos / 60)).padStart(2, '0')}:` +
      `${String(minutos % 60).padStart(2, '0')}`
    );
  }

  private aMinutos(hora: string): number {
    if (!/^\d{2}:\d{2}$/.test(hora)) {
      return NaN;
    }

    const [horas, minutos] = hora.split(':').map(Number);

    return horas * 60 + minutos;
  }

  async guardar(): Promise<void> {
    if (
      this.guardando() ||
      this.cargando() ||
      this.errorCarga() ||
      this.errorEquipo()
    ) {
      return;
    }

    this.guardando.set(true);
    this.mensaje.set('');
    this.error.set('');

    try {
      const franjas: Franja[] = [];

      if (!this.sinAtencion) {
        franjas.push({
          inicio: this.aMinutos(this.inicio1),
          fin: this.aMinutos(this.fin1)
        });

        if (this.segundaFranja) {
          franjas.push({
            inicio: this.aMinutos(this.inicio2),
            fin: this.aMinutos(this.fin2)
          });
        }
      }

      await this.horarios.guardar({
        profesionalId: this.profesionalId,
        fecha: this.fecha,
        franjas
      });

      this.mensaje.set('Horario guardado correctamente.');
    } catch (error: unknown) {
      this.error.set(
        error instanceof FirebaseError
          ? `No se pudo guardar. Código: ${error.code}`
          : error instanceof Error
            ? error.message
            : 'No se pudo guardar el horario.'
      );
    } finally {
      this.guardando.set(false);
    }
  }
}
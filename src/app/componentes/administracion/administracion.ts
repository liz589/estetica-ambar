import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GestionHorarios } from '../../paginas/gestion-horarios/gestion-horarios';
import { GestionEstilistas } from '../../paginas/gestion-estilistas/gestion-estilistas';
import { GestionServicios } from '../gestion-servicios/gestion-servicios';
import { GestionAgenda } from '../gestion-agenda/gestion-agenda';
import { Autenticacion } from '../../servicios/autenticacion';
import { Permisos } from '../../servicios/permisos';
type ApartadoAdmin = 'estilistas' | 'horarios' | 'servicios' | 'agenda';

@Component({
  selector: 'app-administracion',
  imports: [RouterLink, GestionEstilistas, GestionHorarios, GestionServicios, GestionAgenda],
  templateUrl: './administracion.html', styleUrl: './administracion.css'
})
export class Administracion {
  autenticacion = inject(Autenticacion);
  permisos = inject(Permisos);
  private router = inject(Router);
  cerrandoSesion = signal(false);
  error = signal('');
  apartado = signal<ApartadoAdmin>('estilistas');
  menuAdministracion = viewChild<ElementRef<HTMLElement>>('menuAdministracion');
  apartados: { id: ApartadoAdmin; nombre: string }[] = [
    { id: 'estilistas', nombre: 'Estilistas' },
    { id: 'horarios', nombre: 'Horarios' },
    { id: 'servicios', nombre: 'Servicios' },
    { id: 'agenda', nombre: 'Agenda de citas' }
  ];

  seleccionarApartado(id: ApartadoAdmin): void {
    this.apartado.set(id);
    this.menuAdministracion()?.nativeElement.scrollIntoView({
      block: 'start', behavior: 'auto'
    });
  }

  constructor() {
    effect(() => {
      if (!this.permisos.cargando() && !this.permisos.esAdministradora()) void this.router.navigateByUrl('/');
    });
  }
  async cerrarSesion(): Promise<void> {
    if (this.cerrandoSesion()) return;
    this.cerrandoSesion.set(true); this.error.set('');
    try { await this.autenticacion.cerrarSesion(); await this.router.navigateByUrl('/'); }
    catch { this.error.set('No se pudo cerrar la sesión. Inténtalo nuevamente.'); }
    finally { this.cerrandoSesion.set(false); }
  }
}

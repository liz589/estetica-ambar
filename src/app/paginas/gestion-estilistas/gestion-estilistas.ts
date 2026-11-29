import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Profesionales, type Profesional } from '../../servicios/profesionales';
import { CategoriasServicio, type CategoriaServicio } from '../../servicios/categorias-servicio';
@Component({
  selector: 'app-gestion-estilistas', imports: [FormsModule],
  templateUrl: './gestion-estilistas.html', styleUrl: './gestion-estilistas.css'
})
export class GestionEstilistas {
  private servicio = inject(Profesionales);
  private categoriasServicio = inject(CategoriasServicio);
  private destroyRef = inject(DestroyRef);
  personas = signal<Profesional[]>([]); opciones = signal<CategoriaServicio[]>([]);
  cargando = signal(true); guardando = signal(false);
  mensaje = signal(''); error = signal(''); errorCarga = signal(''); errorCategorias = signal('');
  editandoId: string | null = null;
  nombre = ''; activo = true; categorias: string[] = [];
  constructor() {
    this.destroyRef.onDestroy(this.servicio.escuchar(personas => {
      this.personas.set(personas); this.cargando.set(false); this.errorCarga.set('');
    }, () => { this.personas.set([]); this.cargando.set(false); this.errorCarga.set('No se pudo cargar el equipo.'); }));
    this.destroyRef.onDestroy(this.categoriasServicio.escuchar(datos => {
      this.opciones.set(datos); this.errorCategorias.set('');
    }, () => { this.opciones.set([]); this.errorCategorias.set('No se pudieron cargar las especialidades.'); }));
  }
  cambiarCategoria(id: string, seleccionada: boolean): void {
    this.categorias = seleccionada ? [...new Set([...this.categorias, id])] : this.categorias.filter(categoria => categoria !== id);
  }
  editar(persona: Profesional): void {
    this.editandoId = persona.id; this.nombre = persona.nombre;
    this.activo = persona.activo; this.categorias = [...persona.categorias]; this.mensaje.set(''); this.error.set('');
  }
  limpiar(): void { this.editandoId = null; this.nombre = ''; this.activo = true; this.categorias = []; }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true); this.mensaje.set(''); this.error.set('');
    try {
      await this.servicio.guardar(this.editandoId, { nombre: this.nombre, categorias: this.categorias, activo: this.activo });
      this.limpiar(); this.mensaje.set('Estilista guardada correctamente.');
    } catch (e: unknown) { this.error.set(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { this.guardando.set(false); }
  }
  async registrarEquipoActual(): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true); this.mensaje.set(''); this.error.set('');
    try { await this.servicio.registrarEquipoActual(); this.mensaje.set('Equipo registrado sin sobrescribir las estilistas existentes.'); }
    catch (e: unknown) { this.error.set(e instanceof Error ? e.message : 'No se pudo registrar el equipo.'); }
    finally { this.guardando.set(false); }
  }
  nombreCategoria(id: string): string { return this.opciones().find(c => c.id === id)?.nombre ?? id; }
}

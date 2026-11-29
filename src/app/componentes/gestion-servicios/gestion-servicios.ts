import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Tratamientos, type Tratamiento } from '../../servicios/tratamientos';
import { CategoriasServicio, type CategoriaServicio } from '../../servicios/categorias-servicio';

@Component({
  selector: 'app-gestion-servicios',
  imports: [FormsModule],
  templateUrl: './gestion-servicios.html',
  styleUrl: './gestion-servicios.css'
})
export class GestionServicios {
  private servicio = inject(Tratamientos);
  private destroyRef = inject(DestroyRef);
  private categoriasServicio = inject(CategoriasServicio);
  opciones = signal<CategoriaServicio[]>([]);
  errorCategorias = signal('');
  lista = signal<Tratamiento[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  mensaje = signal('');
  error = signal('');
  errorCarga = signal('');
  editandoId: string | null = null;
  nombre = '';
  descripcion = '';
  categoria = '';
  duracion = 45;
  activo = true;
  permiteEfecto = false;

  constructor() {
    this.destroyRef.onDestroy(this.categoriasServicio.escuchar(datos => {
      this.opciones.set(datos); this.errorCategorias.set('');
      if (!this.categoria && !this.editandoId) this.categoria = datos.find(c => c.activo)?.id ?? '';
    }, () => {
      this.opciones.set([]); this.errorCategorias.set('No se pudieron cargar las categorías.');
    }));
    this.destroyRef.onDestroy(this.servicio.escuchar(datos => {
      this.lista.set(datos); this.cargando.set(false); this.errorCarga.set('');
    }, () => {
      this.lista.set([]); this.cargando.set(false);
      this.errorCarga.set('No se pudieron cargar los servicios. Revisa el acceso a Firebase.');
    }));
  }
  nueva(): void {
    this.editandoId = null; this.nombre = ''; this.descripcion = '';
    this.categoria = this.opciones().find(c => c.activo)?.id ?? ''; this.duracion = 45; this.activo = true;
    this.permiteEfecto = false; this.mensaje.set(''); this.error.set('');
  }
  editar(item: Tratamiento): void {
    this.editandoId = item.id; this.nombre = item.nombre; this.descripcion = item.descripcion;
    this.categoria = item.categoria; this.duracion = item.duracion;
    this.activo = item.activo; this.permiteEfecto = !!item.permiteEfecto;
    this.mensaje.set(''); this.error.set('');
  }
  nombreCategoria(id: string): string { return this.opciones().find(c => c.id === id)?.nombre ?? id; }
  async guardar(): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    try {
      await this.servicio.guardar(this.editandoId, {
        nombre: this.nombre, descripcion: this.descripcion, categoria: this.categoria,
        duracion: this.duracion, activo: this.activo, permiteEfecto: this.permiteEfecto
      });
      this.nueva(); this.mensaje.set('Servicio guardado correctamente.');
    } catch (e: unknown) { this.error.set(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { this.guardando.set(false); }
  }
}

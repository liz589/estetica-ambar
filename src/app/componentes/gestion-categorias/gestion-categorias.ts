import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CategoriasServicio, type CategoriaServicio } from '../../servicios/categorias-servicio';
import { categorias as categoriasIniciales } from '../../paginas/catalogo/datos-catalogo';
@Component({
  selector: 'app-gestion-categorias', imports: [FormsModule],
  templateUrl: './gestion-categorias.html', styleUrl: './gestion-categorias.css'
})
export class GestionCategorias {
  private servicio = inject(CategoriasServicio);
  private destroyRef = inject(DestroyRef);
  private archivoInput = viewChild<ElementRef<HTMLInputElement>>('archivoImagen');
  private seleccionImagen = 0;
  lista = signal<CategoriaServicio[]>([]);
  cargando = signal(true); preparando = signal(true); guardando = signal(false);
  procesandoImagen = signal(false); nombreArchivo = signal('');
  mensaje = signal(''); error = signal(''); errorCarga = signal('');
  editandoId: string | null = null;
  nombre = ''; descripcion = ''; imagen = ''; textoAlternativo = ''; activo = true;
  constructor() {
    this.destroyRef.onDestroy(this.servicio.escuchar(datos => {
      this.lista.set(datos); this.cargando.set(false); this.errorCarga.set('');
    }, () => {
      this.lista.set([]); this.cargando.set(false); this.errorCarga.set('No se pudieron cargar las categorías.');
    }));
    this.destroyRef.onDestroy(() => { this.seleccionImagen++; });
    void this.preparar();
  }
  private async preparar(): Promise<void> {
    try { await this.servicio.registrarIniciales(categoriasIniciales); }
    catch (e: unknown) { this.error.set(e instanceof Error ? e.message : 'No se pudieron preparar las categorías.'); }
    finally { this.preparando.set(false); }
  }
  private limpiarArchivo(): void {
    this.seleccionImagen++; this.procesandoImagen.set(false); this.nombreArchivo.set('');
    const input = this.archivoInput()?.nativeElement;
    if (input) input.value = '';
  }
  nueva(): void {
    this.limpiarArchivo(); this.editandoId = null; this.nombre = ''; this.descripcion = ''; this.imagen = '';
    this.textoAlternativo = ''; this.activo = true; this.error.set(''); this.mensaje.set('');
  }
  editar(categoria: CategoriaServicio): void {
    this.limpiarArchivo(); this.editandoId = categoria.id; this.nombre = categoria.nombre;
    this.descripcion = categoria.descripcion; this.imagen = categoria.imagen;
    this.textoAlternativo = categoria.textoAlternativo; this.activo = categoria.activo;
    this.error.set(''); this.mensaje.set('');
  }
  quitarImagen(): void { this.limpiarArchivo(); this.imagen = ''; }

  async seleccionarImagen(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo || this.guardando() || this.preparando()) return;
    const seleccion = ++this.seleccionImagen;
    this.procesandoImagen.set(true); this.error.set(''); this.mensaje.set('');
    try {
      const imagen = await this.optimizarImagen(archivo);
      if (seleccion !== this.seleccionImagen) return;
      this.imagen = imagen; this.nombreArchivo.set(archivo.name);
    } catch (e: unknown) {
      if (seleccion !== this.seleccionImagen) return;
      input.value = '';
      this.error.set(e instanceof Error ? e.message : 'No se pudo leer la imagen.');
    } finally {
      if (seleccion === this.seleccionImagen) this.procesandoImagen.set(false);
    }
  }
  private async optimizarImagen(archivo: File): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
      throw new Error('Selecciona una imagen JPG, PNG o WebP.');
    }
    if (archivo.size === 0 || archivo.size > 8 * 1024 * 1024) {
      throw new Error('La imagen debe tener contenido y pesar como máximo 8 MB.');
    }
    const direccion = URL.createObjectURL(archivo);
    try {
      const foto = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('El archivo no contiene una imagen válida.'));
        img.src = direccion;
      });
      if (!foto.naturalWidth || !foto.naturalHeight) throw new Error('La imagen no tiene dimensiones válidas.');
      const escala = Math.min(1, 960 / Math.max(foto.naturalWidth, foto.naturalHeight));
      let ancho = Math.max(1, Math.round(foto.naturalWidth * escala));
      let alto = Math.max(1, Math.round(foto.naturalHeight * escala));
      let calidad = 0.82;
      const lienzo = document.createElement('canvas');
      const contexto = lienzo.getContext('2d');
      if (!contexto) throw new Error('No se pudo preparar la imagen. Prueba otro navegador.');
      for (let intento = 0; intento < 6; intento++) {
        lienzo.width = ancho; lienzo.height = alto;
        contexto.fillStyle = '#ffffff'; contexto.fillRect(0, 0, ancho, alto);
        contexto.drawImage(foto, 0, 0, ancho, alto);
        const resultado = lienzo.toDataURL('image/jpeg', calidad);
        if (resultado.startsWith('data:image/jpeg;base64,') && resultado.length <= 240000) return resultado;
        if (calidad > 0.55) calidad -= 0.15;
        else { ancho = Math.max(1, Math.round(ancho * 0.8)); alto = Math.max(1, Math.round(alto * 0.8)); }
      }
      throw new Error('No se pudo reducir esta imagen. Selecciona otra fotografía.');
    } finally { URL.revokeObjectURL(direccion); }
  }
  imagenError(evento: Event): void {
    const img = evento.target as HTMLImageElement;
    if (img.getAttribute('src') !== 'imagenes/estudio.webp') img.src = 'imagenes/estudio.webp';
  }
  async guardar(): Promise<void> {
    if (this.guardando() || this.preparando() || this.procesandoImagen()) return;
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    try {
      await this.servicio.guardar(this.editandoId, {
        nombre: this.nombre, descripcion: this.descripcion, imagen: this.imagen,
        textoAlternativo: this.textoAlternativo, activo: this.activo
      });
      this.nueva(); this.mensaje.set('Categoría guardada con su imagen.');
    } catch (e: unknown) { this.error.set(e instanceof Error ? e.message : 'No se pudo guardar la categoría.'); }
    finally { this.guardando.set(false); }
  }
}

import { Injectable } from '@angular/core';
import { collection, doc, getDoc, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

export interface DatosCategoria {
  nombre: string;
  descripcion: string;
  imagen: string;
  textoAlternativo: string;
  activo: boolean;
}
export interface CategoriaServicio extends DatosCategoria { id: string; }

@Injectable({ providedIn: 'root' })
export class CategoriasServicio {
  escuchar(recibir: (categorias: CategoriaServicio[]) => void, fallar: (error: Error) => void): () => void {
    return onSnapshot(collection(db, 'categorias'), resultado => {
      const categorias = resultado.docs.map(d => ({ ...d.data(), id: d.id } as CategoriaServicio));
      categorias.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      recibir(categorias);
    }, fallar);
  }

  async guardar(id: string | null, datos: DatosCategoria): Promise<void> {
    const nombre = datos.nombre.trim();
    const descripcion = datos.descripcion.trim();
    const imagen = datos.imagen.trim() || 'imagenes/estudio.webp';
    const textoAlternativo = datos.textoAlternativo.trim() || nombre;
    if (nombre.length < 2 || nombre.length > 80) throw new Error('El nombre debe tener entre 2 y 80 caracteres.');
    if (descripcion.length < 5 || descripcion.length > 500) throw new Error('La descripción debe tener entre 5 y 500 caracteres.');
    const fotoCargada = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(imagen) && imagen.length <= 250000;
    const imagenExistente = imagen.length <= 2000 && (imagen.startsWith('imagenes/') || imagen.startsWith('https://'));
    if (!fotoCargada && !imagenExistente) throw new Error('La imagen no es válida. Selecciona otra fotografía.');
    if (textoAlternativo.length > 160) throw new Error('El texto alternativo admite hasta 160 caracteres.');
    const registro: DatosCategoria = { nombre, descripcion, imagen, textoAlternativo, activo: !!datos.activo };
    if (id) {
      await updateDoc(doc(db, 'categorias', id), { ...registro });
      return;
    }
    const clave = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!clave) throw new Error('El nombre debe contener letras o números.');
    await runTransaction(db, async tx => {
      const ref = doc(db, 'categorias', clave);
      if ((await tx.get(ref)).exists()) throw new Error('Ya existe una categoría con ese nombre. Puedes editarla.');
      tx.set(ref, registro);
    });
  }

  async registrarIniciales(datos: Record<string, Omit<DatosCategoria, 'activo'>>): Promise<void> {
    const entradas = Object.entries(datos);
    await runTransaction(db, async tx => {
      const refs = entradas.map(([id]) => doc(db, 'categorias', id));
      const existentes = await Promise.all(refs.map(ref => tx.get(ref)));
      entradas.forEach(([, categoria], indice) => {
        if (!existentes[indice].exists()) tx.set(refs[indice], { ...categoria, activo: true });
      });
    });
  }

  async comprobar(id: string, exigirActiva = false): Promise<void> {
    if (!id || id.includes('/')) throw new Error('Selecciona una categoría válida.');
    const categoria = await getDoc(doc(db, 'categorias', id));
    if (!categoria.exists() || (exigirActiva && categoria.data()['activo'] !== true)) {
      throw new Error('La categoría no existe o no está activa. Revisa Categorías en administración.');
    }
  }
}

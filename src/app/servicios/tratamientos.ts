import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, getDoc, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { CategoriasServicio } from './categorias-servicio';
export interface DatosTratamiento {
  categoria: string; nombre: string; descripcion: string; duracion: number; permiteEfecto?: boolean; activo: boolean;
}
export interface Tratamiento extends DatosTratamiento { id: string; }
@Injectable({ providedIn: 'root' })
export class Tratamientos {
  private categorias = inject(CategoriasServicio);
  escuchar(recibir: (datos: Tratamiento[]) => void, fallar: (error: Error) => void): () => void {
    return onSnapshot(collection(db, 'servicios'), resultado => {
      const datos = resultado.docs.map(d => ({ ...d.data(), id: d.id } as Tratamiento));
      datos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); recibir(datos);
    }, fallar);
  }
  async guardar(id: string | null, datos: DatosTratamiento): Promise<void> {
    const nombre = datos.nombre.trim(), descripcion = datos.descripcion.trim(), duracion = Number(datos.duracion);
    if (nombre.length < 2 || nombre.length > 100) throw new Error('El nombre debe tener entre 2 y 100 caracteres.');
    if (descripcion.length < 5 || descripcion.length > 600) throw new Error('La descripción debe tener entre 5 y 600 caracteres.');
    if (!Number.isInteger(duracion) || duracion < 15 || duracion > 480 || duracion % 15 !== 0) throw new Error('La duración debe ser múltiplo de 15, entre 15 y 480 minutos.');
    await this.categorias.comprobar(datos.categoria, datos.activo);
    const registro: DatosTratamiento = { nombre, descripcion, duracion, categoria: datos.categoria, permiteEfecto: !!datos.permiteEfecto, activo: !!datos.activo };
    if (id) await updateDoc(doc(db, 'servicios', id), { ...registro });
    else await addDoc(collection(db, 'servicios'), registro);
  }
  async registrarIniciales(iniciales: Record<string, Omit<DatosTratamiento, 'activo'>>): Promise<void> {
    const entradas = Object.entries(iniciales);
    await runTransaction(db, async tx => {
      const refs = entradas.map(([id]) => doc(db, 'servicios', id));
      const existentes = await Promise.all(refs.map(ref => tx.get(ref)));
      entradas.forEach(([, datos], i) => {
        if (!existentes[i].exists()) tx.set(refs[i], { ...datos, permiteEfecto: !!datos.permiteEfecto, activo: true });
      });
    });
  }
  async validarParaReserva(id: string): Promise<Tratamiento> {
    const resultado = await getDoc(doc(db, 'servicios', id));
    if (!resultado.exists() || resultado.data()['activo'] !== true) throw new Error('Este tratamiento ya no está disponible. Elige otro.');
    const servicio = { ...resultado.data(), id: resultado.id } as Tratamiento;
    await this.categorias.comprobar(servicio.categoria, true);
    return servicio;
  }
}

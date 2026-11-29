import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { CategoriasServicio } from './categorias-servicio';
export interface DatosProfesional { nombre: string; categorias: string[]; activo: boolean; }
export interface Profesional extends DatosProfesional { id: string; }
@Injectable({ providedIn: 'root' })
export class Profesionales {
  private categoriasServicio = inject(CategoriasServicio);
  escuchar(recibir: (personas: Profesional[]) => void, fallar: (error: Error) => void): () => void {
    return onSnapshot(collection(db, 'profesionales'), resultado => {
      const personas = resultado.docs.map(d => ({ ...d.data(), id: d.id } as Profesional));
      personas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); recibir(personas);
    }, fallar);
  }
  async guardar(id: string | null, datos: DatosProfesional): Promise<void> {
    const nombre = datos.nombre.trim(), categorias = [...new Set(datos.categorias)];
    if (nombre.length < 2 || nombre.length > 80) throw new Error('El nombre debe tener entre 2 y 80 caracteres.');
    if (!categorias.length || categorias.length > 30) throw new Error('Selecciona entre 1 y 30 especialidades.');
    await Promise.all(categorias.map(categoria => this.categoriasServicio.comprobar(categoria)));
    const profesional: DatosProfesional = { nombre, categorias, activo: !!datos.activo };
    if (id) await updateDoc(doc(db, 'profesionales', id), { ...profesional });
    else await addDoc(collection(db, 'profesionales'), profesional);
  }
  async registrarEquipoActual(): Promise<void> {
    const iniciales: Profesional[] = [
      { id: 'valeria', nombre: 'Valeria', categorias: ['manicura', 'pedicura', 'cejas', 'pestanas'], activo: true },
      { id: 'camila', nombre: 'Camila', categorias: ['manicura', 'pedicura'], activo: true },
      { id: 'sofia', nombre: 'Sofía', categorias: ['cejas', 'pestanas'], activo: true }
    ];
    await runTransaction(db, async tx => {
      const refs = iniciales.map(persona => doc(db, 'profesionales', persona.id));
      const existentes = await Promise.all(refs.map(ref => tx.get(ref)));
      iniciales.forEach((persona, i) => {
        if (!existentes[i].exists()) tx.set(refs[i], { nombre: persona.nombre, categorias: persona.categorias, activo: persona.activo });
      });
    });
  }
}

import { Injectable } from '@angular/core';
import { getAuth } from 'firebase/auth';
import { collection, doc, onSnapshot, query, runTransaction, where } from 'firebase/firestore';
import { db } from '../firebase';

export interface CitaAgenda {
  clienteNombre?: string;
  clienteCorreo?: string;
  id: string; clienteId: string; nombre: string; profesionalNombre: string;
  profesionalId: string; fecha: string; inicio: number; fin: number;
  estado: 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';
}
@Injectable({ providedIn: 'root' })
export class AgendaAdministrativa {
  escucharFecha(fecha: string, recibir: (citas: CitaAgenda[]) => void, fallar: (e: Error) => void): () => void {
    return onSnapshot(query(collection(db, 'reservas'), where('fecha', '==', fecha)), resultado => {
      const citas = resultado.docs.map(d => ({ ...d.data(), id: d.id } as CitaAgenda));
      citas.sort((a, b) => a.inicio - b.inicio || a.profesionalNombre.localeCompare(b.profesionalNombre, 'es'));
      recibir(citas);
    }, fallar);
  }
  async cambiarEstado(id: string, estado: 'CANCELADA' | 'ATENDIDA'): Promise<void> {
    if (estado !== 'CANCELADA' && estado !== 'ATENDIDA') throw new Error('Estado no válido.');
    const uid = getAuth(db.app).currentUser?.uid;
    if (!uid) throw new Error('Inicia sesión como administradora.');
    await runTransaction(db, async tx => {
      const reservaRef = doc(db, 'reservas', id);
      const ocupacionRef = doc(db, 'disponibilidad', id);
      const [admin, reserva, ocupacion] = await Promise.all([
        tx.get(doc(db, 'administradores', uid)), tx.get(reservaRef), tx.get(ocupacionRef)
      ]);
      if (!admin.exists() || admin.data()['activo'] !== true) throw new Error('Necesitas permisos de administradora.');
      if (!reserva.exists()) throw new Error('La cita ya no existe.');
      const cita = reserva.data() as Omit<CitaAgenda, 'id'>;
      if (cita.estado !== 'CONFIRMADA') throw new Error('Solo se puede cambiar una cita confirmada.');
      if (!ocupacion.exists() || ocupacion.data()['estado'] !== 'CONFIRMADA') {
        throw new Error('La reserva y su disponibilidad no coinciden. No se realizó ningún cambio.');
      }
      const fin = this.instante(cita.fecha, cita.fin);
      if (!Number.isFinite(fin)) throw new Error('La fecha u hora de la cita no es válida.');
      if (estado === 'ATENDIDA' && fin > Date.now()) throw new Error('Solo puedes marcar atendida una cita cuyo horario ya terminó.');
      tx.update(reservaRef, { estado });
      tx.update(ocupacionRef, { estado });
    });
  }
  instante(fecha: string, minutos: number): number {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isInteger(minutos) || minutos < 0 || minutos > 1440) return NaN;
    return new Date(`${fecha}T00:00:00-05:00`).getTime() + minutos * 60000;
  }
}

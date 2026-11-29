import { Injectable } from '@angular/core';

import {
  collection,
  doc,
  getDocsFromServer,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  onSnapshot
} from 'firebase/firestore';

import { auth, db } from '../firebase';

export type EstadoReserva =
  | 'CONFIRMADA'
  | 'CANCELADA'
  | 'ATENDIDA';

export interface DatosReserva {
  clienteNombre: string;
  servicioId: string;
  nombre: string;
  fecha: string;
  inicio: number;
  fin: number;
  efecto: string;
  profesionalId: string;
  profesionalNombre: string;
}

export interface ReservaGuardada extends DatosReserva {
  id: string;
  clienteId: string;
  clienteCorreo: string;
  estado: EstadoReserva;
}
export interface Ocupacion {
  profesionalId: string;
  fecha: string;
  inicio: number;
  fin: number;
  estado: EstadoReserva;
}
@Injectable({
  providedIn: 'root'
})
export class Reservas {
  async guardar(cita: DatosReserva): Promise<ReservaGuardada> {
    const usuario = auth.currentUser;

    if (!usuario) {
      throw new Error('Inicia sesión para reservar.');
    }

    const clienteNombre = cita.clienteNombre.trim().replace(/\s+/g, ' ');
    const clienteCorreo = usuario.email;
    if (clienteNombre.length < 2 || clienteNombre.length > 100) {
      throw new Error('Escribe el nombre de la clienta, entre 2 y 100 caracteres.');
    }
    if (!clienteCorreo || clienteCorreo.length > 254) {
      throw new Error('Tu cuenta debe tener un correo para reservar.');
    }

    const horas = String(
      Math.floor(cita.inicio / 60)
    ).padStart(2, '0');

    const minutos = String(
      cita.inicio % 60
    ).padStart(2, '0');

    const fechaInicio = new Date(
      `${cita.fecha}T${horas}:${minutos}:00-05:00`
    );
    

    if (
      !Number.isFinite(fechaInicio.getTime()) ||
      fechaInicio.getTime() <= Date.now() ||
      !Number.isInteger(cita.inicio) ||
      !Number.isInteger(cita.fin) ||
      cita.fin <= cita.inicio
    ) {
      throw new Error('La fecha o el horario no son válidos.');
    }

    const consulta = query(
      collection(db, 'disponibilidad'),
      where('fecha', '==', cita.fecha)
    );

    const resultado = await getDocsFromServer(consulta);

    const hayCruce = resultado.docs.some(documento => {
      const ocupacion = documento.data();

      return ocupacion['profesionalId'] === cita.profesionalId
        && ocupacion['estado'] === 'CONFIRMADA'
        && cita.inicio < ocupacion['fin']
        && cita.fin > ocupacion['inicio'];
    });

    if (hayCruce) {
      throw new Error(
        'Ese horario ya está ocupado. Elige otro.'
      );
    }

    const referenciaReserva = doc(collection(db, 'reservas'));

    const referenciaDisponibilidad = doc(
      db,
      'disponibilidad',
      referenciaReserva.id
    );

    const reserva = {
      servicioId: cita.servicioId,
      nombre: cita.nombre,
      fecha: cita.fecha,
      inicio: cita.inicio,
      fin: cita.fin,
      efecto: cita.efecto,
      profesionalId: cita.profesionalId,
      profesionalNombre: cita.profesionalNombre,
      clienteId: usuario.uid,
      clienteNombre,
      clienteCorreo,
      estado: 'CONFIRMADA' as const
    };

    const operacion = writeBatch(db);

    operacion.set(referenciaReserva, {
      ...reserva,
      inicioEn: Timestamp.fromDate(fechaInicio),
      creadaEn: serverTimestamp()
    });

    operacion.set(referenciaDisponibilidad, {
      profesionalId: reserva.profesionalId,
      fecha: reserva.fecha,
      inicio: reserva.inicio,
      fin: reserva.fin,
      estado: reserva.estado
    });

    await operacion.commit();

    return {
      ...reserva,
      id: referenciaReserva.id
    };
  }
  escucharMisReservas(
  clienteId: string,
  recibir: (reservas: ReservaGuardada[]) => void,
  fallar: (error: Error) => void
): () => void {
  const consulta = query(
    collection(db, 'reservas'),
    where('clienteId', '==', clienteId)
  );

  return onSnapshot(
    consulta,
    resultado => {
      const reservas = resultado.docs.map(documento => ({
        ...documento.data(),
        id: documento.id
      } as ReservaGuardada));

      reservas.sort((a, b) =>
        a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio
      );

      recibir(reservas);
    },
    error => fallar(error)
  );
}

escucharDisponibilidad(
  fecha: string,
  recibir: (ocupaciones: Ocupacion[]) => void,
  fallar: (error: Error) => void
): () => void {
  const consulta = query(
    collection(db, 'disponibilidad'),
    where('fecha', '==', fecha)
  );

  return onSnapshot(
    consulta,
    resultado => {
      const ocupaciones = resultado.docs.map(
        documento => documento.data() as Ocupacion
      );

      recibir(ocupaciones);
    },
    error => fallar(error)
  );
}
async cancelar(id: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Inicia sesión para cancelar tu cita.');
  }

  const operacion = writeBatch(db);

  operacion.update(doc(db, 'reservas', id), {
    estado: 'CANCELADA'
  });

  operacion.update(doc(db, 'disponibilidad', id), {
    estado: 'CANCELADA'
  });

  await operacion.commit();
}
}

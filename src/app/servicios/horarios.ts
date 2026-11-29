import { Injectable } from '@angular/core';

import {
    collection,
    doc,
    getDocFromServer,
    getDocsFromServer,
    onSnapshot,
    query,
    setDoc,
    where
} from 'firebase/firestore';

import { db } from '../firebase';

export interface Franja {
    inicio: number;
    fin: number;
}
export const HORARIO_POR_DEFECTO: Franja[] = [
    { inicio: 9 * 60, fin: 13 * 60 },
    { inicio: 14 * 60, fin: 18 * 60 }
];

export interface Horario {
    profesionalId: string;
    fecha: string;
    franjas: Franja[];
}

@Injectable({
    providedIn: 'root'
})
export class Horarios {
    private referencia(profesionalId: string, fecha: string) {
        return doc(db, 'horarios', `${profesionalId}_${fecha}`);
    }

    escucharFecha(
        fecha: string,
        recibir: (horarios: Horario[]) => void,
        fallar: (error: Error) => void
    ): () => void {
        return onSnapshot(
            query(
                collection(db, 'horarios'),
                where('fecha', '==', fecha)
            ),
            resultado => recibir(
                resultado.docs.map(documento => documento.data() as Horario)
            ),
            error => fallar(error)
        );
    }

    async guardar(horario: Horario): Promise<void> {
        const hoy = new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'America/Guayaquil'
        }).format(new Date());

        if (
            !horario.profesionalId ||
            !/^\d{4}-\d{2}-\d{2}$/.test(horario.fecha) ||
            horario.fecha < hoy
        ) {
            throw new Error('Selecciona una profesional y una fecha válida.');
        }

        const franjas = horario.franjas
            .map(franja => ({ ...franja }))
            .sort((a, b) => a.inicio - b.inicio);

        if (
            franjas.length > 2 ||
            franjas.some(franja =>
                !Number.isInteger(franja.inicio) ||
                !Number.isInteger(franja.fin) ||
                franja.inicio < 0 ||
                franja.fin > 1440 ||
                franja.inicio >= franja.fin
            )
        ) {
            throw new Error('Comprueba las horas de inicio y fin.');
        }

        if (
            franjas.length === 2 &&
            franjas[0].fin > franjas[1].inicio
        ) {
            throw new Error('Las dos franjas no pueden superponerse.');
        }

        const ocupaciones = await getDocsFromServer(
            query(
                collection(db, 'disponibilidad'),
                where('fecha', '==', horario.fecha)
            )
        );

        const ahora = Date.now();

        const incompatible = ocupaciones.docs.some(documento => {
            const cita = documento.data();

            if (
                cita['profesionalId'] !== horario.profesionalId ||
                cita['estado'] !== 'CONFIRMADA'
            ) {
                return false;
            }

            const finMinutos = cita['fin'] as number;
            const horas = String(Math.floor(finMinutos / 60)).padStart(2, '0');
            const minutos = String(finMinutos % 60).padStart(2, '0');

            const finEn = new Date(
                `${horario.fecha}T${horas}:${minutos}:00-05:00`
            ).getTime();

            if (finEn <= ahora) {
                return false;
            }

            return !franjas.some(franja =>
                cita['inicio'] >= franja.inicio &&
                cita['fin'] <= franja.fin
            );
        });

        if (incompatible) {
            throw new Error(
                'Hay una cita confirmada que quedaría fuera del horario. ' +
                'Conserva una franja que incluya toda esa cita.'
            );
        }

        await setDoc(
            this.referencia(horario.profesionalId, horario.fecha),
            {
                profesionalId: horario.profesionalId,
                fecha: horario.fecha,
                franjas
            }
        );
    }

    async comprobarReserva(
        profesionalId: string,
        fecha: string,
        inicio: number,
        fin: number
    ): Promise<void> {
        const [documento, profesional] = await Promise.all([
            getDocFromServer(this.referencia(profesionalId, fecha)),
            getDocFromServer(doc(db, 'profesionales', profesionalId))
        ]);

        if (
            !profesional.exists() ||
            profesional.data()['activo'] !== true
        ) {
            throw new Error('La profesional ya no está disponible.');
        }

        const franjas = documento.exists()
            ? (documento.data() as Horario).franjas
            : HORARIO_POR_DEFECTO;

        const dentroDelHorario = franjas.some(
            franja => inicio >= franja.inicio && fin <= franja.fin
        );

        if (!dentroDelHorario) {
            throw new Error(
                'La profesional no atiende en ese horario. Revisa tu selección.'
            );
        }
    }
}
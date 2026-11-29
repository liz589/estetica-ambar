import {
  Injectable,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';

import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Autenticacion } from './autenticacion';

@Injectable({
  providedIn: 'root'
})
export class Permisos {
  private autenticacion = inject(Autenticacion);

  private uidAdministrador = signal<string | null>(null);
  private consultando = signal(false);

  error = signal('');

  esAdministradora = computed(() => {
    const uid = this.autenticacion.usuario()?.uid;

    return !!uid && this.uidAdministrador() === uid;
  });

  cargando = computed(() =>
    this.autenticacion.cargandoSesion() || this.consultando()
  );

  constructor() {
    effect(onCleanup => {
      const usuario = this.autenticacion.usuario();

      this.uidAdministrador.set(null);
      this.error.set('');
      this.consultando.set(!!usuario);

      if (!usuario) {
        return;
      }

      const dejarDeEscuchar = onSnapshot(
        doc(db, 'administradores', usuario.uid),
        documento => {
          this.uidAdministrador.set(
            documento.exists() &&
            documento.data()['activo'] === true
              ? usuario.uid
              : null
          );

          this.consultando.set(false);
        },
        () => {
          this.uidAdministrador.set(null);
          this.consultando.set(false);
          this.error.set(
            'No se pudo comprobar tu permiso de administración.'
          );
        }
      );

      onCleanup(dejarDeEscuchar);
    });
  }
}
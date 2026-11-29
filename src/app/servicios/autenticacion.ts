import {
  DestroyRef,
  Injectable,
  inject,
  signal
} from '@angular/core';

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User
} from 'firebase/auth';

import { auth } from '../firebase';

@Injectable({
  providedIn: 'root'
})
export class Autenticacion {
  usuario = signal<User | null>(null);
  cargandoSesion = signal(true);
  errorSesion = signal('');

  private destroyRef = inject(DestroyRef);

  constructor() {
    const dejarDeEscuchar = onAuthStateChanged(
      auth,
      usuario => {
        this.usuario.set(usuario);
        this.errorSesion.set('');
        this.cargandoSesion.set(false);
      },
      () => {
        this.errorSesion.set(
          'No se pudo comprobar la sesión. Recarga la página.'
        );
        this.cargandoSesion.set(false);
      }
    );

    this.destroyRef.onDestroy(dejarDeEscuchar);
  }

  registrar(correo: string, clave: string) {
    return createUserWithEmailAndPassword(
      auth,
      correo.trim(),
      clave
    );
  }

  iniciarSesion(correo: string, clave: string) {
    return signInWithEmailAndPassword(
      auth,
      correo.trim(),
      clave
    );
  }

  cerrarSesion() {
    return signOut(auth);
  }
}
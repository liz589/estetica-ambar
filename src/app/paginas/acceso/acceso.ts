import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { Autenticacion } from '../../servicios/autenticacion';

@Component({
  selector: 'app-acceso',
  imports: [FormsModule, RouterLink],
  templateUrl: './acceso.html',
  styleUrl: './acceso.css'
})
export class Acceso {
  autenticacion = inject(Autenticacion);
  private router = inject(Router);
  enModal = input(false);
  autenticado = output<void>();

  modoRegistro = signal(false);
  enviando = signal(false);
  error = signal('');

  correo = '';
  clave = '';
  confirmarClave = '';

  cambiarModo(formulario: NgForm): void {
    this.modoRegistro.update(valor => !valor);
    this.error.set('');

    formulario.resetForm({
      correo: this.correo,
      clave: '',
      confirmarClave: ''
    });
  }

  async enviar(formulario: NgForm): Promise<void> {
    if (this.enviando() || this.autenticacion.cargandoSesion()) {
      return;
    }

    this.error.set('');

    if (formulario.invalid) {
      formulario.control.markAllAsTouched();
      return;
    }

    if (
      this.modoRegistro() &&
      this.clave !== this.confirmarClave
    ) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.enviando.set(true);

    try {
      if (this.modoRegistro()) {
        await this.autenticacion.registrar(
          this.correo,
          this.clave
        );
      } else {
        await this.autenticacion.iniciarSesion(
          this.correo,
          this.clave
        );
      }

      this.clave = '';
      this.confirmarClave = '';

      if (this.enModal()) {
        this.autenticado.emit();
      } else {
        await this.router.navigateByUrl('/');
      }
    } catch (error) {
      const mensajes: Record<string, string> = {
        'auth/email-already-in-use':
          'Este correo ya tiene una cuenta. Inicia sesión.',
        'auth/invalid-email':
          'Escribe un correo válido.',
        'auth/weak-password':
          'La contraseña no cumple los requisitos del proyecto.',
        'auth/invalid-credential':
          'Revisa tu correo y contraseña.',
        'auth/too-many-requests':
          'Se realizaron demasiados intentos. Inténtalo más tarde.',
        'auth/network-request-failed':
          'No se pudo conectar. Revisa tu conexión.',
        'auth/operation-not-allowed':
          'Activa Correo electrónico/contraseña en Firebase Authentication.'
      };

      this.error.set(
        error instanceof FirebaseError
          ? mensajes[error.code] ?? 'No se pudo completar el acceso.'
          : 'Ocurrió un error. Inténtalo nuevamente.'
      );
    } finally {
      this.enviando.set(false);
    }
  }
}
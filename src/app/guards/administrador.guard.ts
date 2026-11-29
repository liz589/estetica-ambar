import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { doc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase';

export const administradorGuard: CanActivateFn = async () => {
  const router = inject(Router);

  try {
    await auth.authStateReady();

    const usuario = auth.currentUser;

    if (!usuario) {
      return router.createUrlTree(['/acceso']);
    }

    const permiso = await getDocFromServer(
      doc(db, 'administradores', usuario.uid)
    );

    if (
      auth.currentUser?.uid === usuario.uid &&
      permiso.exists() &&
      permiso.data()['activo'] === true
    ) {
      return true;
    }

    return router.createUrlTree(['/']);
  } catch {
    return router.createUrlTree(['/']);
  }
};
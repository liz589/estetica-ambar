import { Routes } from '@angular/router';
import { Catalogo } from './paginas/catalogo/catalogo';
import { Acceso } from './paginas/acceso/acceso';
import { administradorGuard } from './guards/administrador.guard';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [administradorGuard],
    loadComponent: () =>
  import('./paginas/administracion/administracion')
    .then(modulo => modulo.Administracion)
  },
  { path: '', component: Catalogo },
  { path: 'acceso', component: Acceso },
  { path: '**', redirectTo: '' }
];
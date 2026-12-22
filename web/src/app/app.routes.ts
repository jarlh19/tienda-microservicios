import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'catalogo',
    title: 'Catálogo | Tienda',
    loadComponent: () => import('./catalogo/catalogo').then((m) => m.Catalogo),
  },
  {
    path: 'pedidos/nuevo',
    title: 'Nuevo pedido | Tienda',
    loadComponent: () => import('./pedidos/nuevo-pedido').then((m) => m.NuevoPedido),
  },
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  { path: '**', redirectTo: 'catalogo' },
];

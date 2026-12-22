import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'catalogo',
    title: 'Catálogo | Tienda',
    loadComponent: () => import('./catalogo/catalogo').then((m) => m.Catalogo),
  },
  {
    path: 'pedidos',
    title: 'Pedidos | Tienda',
    loadComponent: () => import('./pedidos/lista-pedidos').then((m) => m.ListaPedidos),
  },
  // Va antes de pedidos/:id: gana la primera ruta que coincide, y "nuevo" pasaría por un id.
  {
    path: 'pedidos/nuevo',
    title: 'Nuevo pedido | Tienda',
    loadComponent: () => import('./pedidos/nuevo-pedido').then((m) => m.NuevoPedido),
  },
  {
    path: 'pedidos/:id',
    title: 'Detalle del pedido | Tienda',
    loadComponent: () => import('./pedidos/detalle-pedido').then((m) => m.DetallePedido),
  },
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  { path: '**', redirectTo: 'catalogo' },
];

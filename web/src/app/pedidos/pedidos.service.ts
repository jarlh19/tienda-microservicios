import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

import { ErrorApi } from '../core/error-api';
import { SolicitudPedido, Pedido } from './pedido';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);

  /**
   * Un pedido cancelado también es una respuesta correcta: hay que mirar su estado.
   *
   * Si la saga se interrumpe, el error trae el id del pedido, que ya quedó registrado. Se consulta
   * ese pedido en vez de reintentar, porque otro POST crearía un duplicado.
   */
  crear(solicitud: SolicitudPedido): Observable<Pedido> {
    return this.http
      .post<Pedido>('/api/pedidos', solicitud)
      .pipe(
        catchError((error: ErrorApi) =>
          error.pedidoId ? this.buscar(error.pedidoId) : throwError(() => error),
        ),
      );
  }

  /** Los más recientes primero. */
  listar(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>('/api/pedidos');
  }

  buscar(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`/api/pedidos/${id}`);
  }
}

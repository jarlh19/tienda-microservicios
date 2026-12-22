import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, map, merge, of, Subject, switchMap } from 'rxjs';

import { Producto } from '../catalogo/producto';
import { ProductosService } from '../catalogo/productos.service';
import { ErrorApi } from '../core/error-api';
import { SolesPipe } from '../core/soles.pipe';
import { EtiquetaEstado } from './etiqueta-estado';
import { MensajeEstado } from './mensaje-estado';
import { Pedido } from './pedido';
import { PedidosService } from './pedidos.service';

@Component({
  selector: 'app-detalle-pedido',
  imports: [
    DatePipe,
    EtiquetaEstado,
    MatButtonModule,
    MatProgressBarModule,
    MensajeEstado,
    RouterLink,
    SolesPipe,
  ],
  templateUrl: './detalle-pedido.html',
  styleUrl: './detalle-pedido.scss',
})
export class DetallePedido {
  private readonly servicioPedidos = inject(PedidosService);
  private readonly servicioProductos = inject(ProductosService);

  /** Viene de la ruta /pedidos/:id. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly actualizar = new Subject<void>();
  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly noExiste = signal(false);
  private readonly productos = signal<Producto[]>([]);

  /** El pedido solo guarda el id de cada producto; el nombre se busca en el catálogo. */
  protected readonly lineas = computed(() =>
    (this.pedido()?.lineas ?? []).map(({ productoId, cantidad }) => ({
      productoId,
      cantidad,
      nombre:
        this.productos().find((producto) => producto.id === productoId)?.nombre ??
        `Producto ${productoId}`,
    })),
  );

  protected readonly enProceso = computed(() => {
    const estado = this.pedido()?.estado;
    return estado !== undefined && estado !== 'CONFIRMADO' && estado !== 'CANCELADO';
  });

  constructor() {
    const alActualizar = this.actualizar.pipe(map(() => this.id()));

    merge(toObservable(this.id), alActualizar)
      .pipe(
        switchMap((id) => this.consultar(id)),
        takeUntilDestroyed(),
      )
      .subscribe(({ pedido, productos }) => {
        this.pedido.set(pedido);
        this.productos.set(productos);
      });
  }

  private consultar(id: number) {
    this.cargando.set(true);
    this.error.set('');

    // Las dos consultas salen a la vez y forkJoin espera a ambas.
    return forkJoin({
      pedido: this.servicioPedidos.buscar(id),
      // Sin catálogo el pedido igual se puede mostrar, solo que sin los nombres.
      productos: this.servicioProductos.buscar().pipe(catchError(() => of<Producto[]>([]))),
    }).pipe(
      catchError((error: ErrorApi) => {
        this.pedido.set(null);
        // Un 400 aquí es una dirección mal escrita, como /pedidos/abc.
        const noExiste = error.estado === 404 || error.estado === 400;
        this.noExiste.set(noExiste);
        this.error.set(noExiste ? 'No encontramos ese pedido.' : error.message);
        return EMPTY;
      }),
      finalize(() => this.cargando.set(false)),
    );
  }
}

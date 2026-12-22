import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ErrorApi } from '../core/error-api';
import { SolesPipe } from '../core/soles.pipe';
import { EtiquetaEstado } from './etiqueta-estado';
import { Pedido } from './pedido';
import { PedidosService } from './pedidos.service';

@Component({
  selector: 'app-lista-pedidos',
  imports: [
    DatePipe,
    EtiquetaEstado,
    MatButtonModule,
    MatProgressBarModule,
    MatTableModule,
    RouterLink,
    SolesPipe,
  ],
  templateUrl: './lista-pedidos.html',
  styleUrl: './lista-pedidos.scss',
})
export class ListaPedidos {
  private readonly servicio = inject(PedidosService);
  private readonly alSalir = inject(DestroyRef);

  protected readonly columnas = ['id', 'cliente', 'estado', 'total', 'fecha', 'ver'];
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    this.servicio
      .listar()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.alSalir),
      )
      .subscribe({
        next: (pedidos) => this.pedidos.set(pedidos),
        error: (error: ErrorApi) => this.error.set(error.message),
      });
  }
}

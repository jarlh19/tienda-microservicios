import { Component, computed, input } from '@angular/core';

import { EstadoPedido } from './pedido';

const NOMBRES: Record<EstadoPedido, string> = {
  PENDIENTE: 'En proceso',
  STOCK_RESERVADO: 'En proceso',
  CONFIRMADO: 'Confirmado',
  COMPENSANDO: 'Cancelación en proceso',
  CANCELADO: 'Cancelado',
};

@Component({
  selector: 'app-etiqueta-estado',
  template: `{{ nombre() }}`,
  host: { '[class]': 'estado()' },
  styles: `
    :host {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 6px;
      background: #f8ecd0;
      color: #6b4500;
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.5;
      white-space: nowrap;
    }

    @media (max-width: 480px) {
      :host {
        white-space: normal;
      }
    }

    :host(.CONFIRMADO) {
      background: #e0f0e5;
      color: #17603a;
    }

    :host(.CANCELADO) {
      background: #f8e3e1;
      color: #96231f;
    }
  `,
})
export class EtiquetaEstado {
  readonly estado = input.required<EstadoPedido>();
  protected readonly nombre = computed(() => NOMBRES[this.estado()]);
}

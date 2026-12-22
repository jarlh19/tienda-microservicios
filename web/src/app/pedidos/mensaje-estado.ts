import { Component, input } from '@angular/core';

import { MotivoPipe } from './motivo.pipe';
import { Pedido } from './pedido';

/** Explica en palabras simples un pedido que no se confirmó. */
@Component({
  selector: 'app-mensaje-estado',
  imports: [MotivoPipe],
  template: `
    @switch (pedido().estado) {
      @case ('CONFIRMADO') {}
      @case ('CANCELADO') {
        <p>{{ pedido().motivo ?? '' | motivo }}</p>
      }
      @case ('COMPENSANDO') {
        <p>{{ pedido().motivo ?? '' | motivo }}</p>
        <p>Estamos deshaciendo el pedido. Puede tardar un momento.</p>
      }
      @default {
        <p>El pedido quedó registrado y todavía se está procesando. No lo envíes de nuevo.</p>
      }
    }
  `,
  styles: `
    p {
      margin: 0 0 16px;
    }
  `,
})
export class MensajeEstado {
  readonly pedido = input.required<Pedido>();
}

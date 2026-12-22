import { Pipe, PipeTransform } from '@angular/core';

/** Los motivos cuyo detalle es técnico (excepciones, circuit breaker) y no le sirve al usuario. */
const TEXTO_POR_CODIGO: Record<string, string> = {
  INVENTARIO_NO_DISPONIBLE: 'No pudimos reservar los productos porque el almacén no respondió.',
  PAGOS_NO_DISPONIBLE: 'No pudimos cobrar porque el servicio de pagos no respondió.',
  SAGA_INTERRUMPIDA: 'El pedido se interrumpió antes de terminar.',
};

/** Convierte el motivo "CODIGO: detalle" de un pedido en una frase para el usuario. */
@Pipe({ name: 'motivo' })
export class MotivoPipe implements PipeTransform {
  transform(motivo: string): string {
    const separador = motivo.indexOf(': ');
    if (separador === -1) {
      return motivo;
    }
    const codigo = motivo.slice(0, separador);
    const detalle = motivo.slice(separador + 2);
    return TEXTO_POR_CODIGO[codigo] ?? detalle;
  }
}

import { ValidatorFn } from '@angular/forms';

/**
 * Valida que la cantidad no pase del stock del producto elegido en la misma línea.
 *
 * Solo evita enviar un pedido que ya se sabe que fallará. Quien decide es inventario, porque otro
 * cliente puede llevarse las últimas unidades mientras se llena el formulario.
 */
export function stockSuficiente(stockDe: (productoId: number) => number | undefined): ValidatorFn {
  return (cantidad) => {
    const productoId = cantidad.parent?.get('productoId')?.value;
    const disponible = productoId == null ? undefined : stockDe(productoId);

    return disponible !== undefined && cantidad.value > disponible
      ? { stock: { disponible } }
      : null;
  };
}

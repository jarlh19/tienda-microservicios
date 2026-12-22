import { Pipe, PipeTransform } from '@angular/core';

/** Muestra un monto como "S/ 2899.00", siempre con dos decimales y sin separador de miles. */
@Pipe({ name: 'soles' })
export class SolesPipe implements PipeTransform {
  transform(monto: number): string {
    return `S/ ${monto.toFixed(2)}`;
  }
}

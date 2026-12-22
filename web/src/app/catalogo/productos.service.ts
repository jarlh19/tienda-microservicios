import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Producto } from './producto';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);

  /** Sin nombre devuelve todo el catálogo. */
  buscar(nombre = ''): Observable<Producto[]> {
    return this.http.get<Producto[]>('/api/inventario/productos', {
      params: nombre ? { nombre } : {},
    });
  }
}

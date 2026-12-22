import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Producto } from './producto';
import { ProductosService } from './productos.service';

describe('ProductosService', () => {
  let servicio: ProductosService;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(ProductosService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('sin texto pide el catálogo completo, sin parámetros', () => {
    const mouse: Producto = { id: 1, nombre: 'Mouse', precio: 45.9, stock: 50 };
    let recibidos: Producto[] = [];

    servicio.buscar().subscribe((productos) => (recibidos = productos));
    const peticion = servidor.expectOne('/api/inventario/productos');
    peticion.flush([mouse]);

    expect(peticion.request.method).toBe('GET');
    expect(recibidos).toEqual([mouse]);
  });

  it('con texto lo envía en el parámetro nombre, codificado', () => {
    servicio.buscar('24" & más').subscribe();

    const peticion = servidor.expectOne((r) => r.url === '/api/inventario/productos');
    expect(peticion.request.params.get('nombre')).toBe('24" & más');
    expect(peticion.request.urlWithParams).toContain('%26');
    peticion.flush([]);
  });
});

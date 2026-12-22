import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { erroresInterceptor } from '../core/errores.interceptor';
import { ListaPedidos } from './lista-pedidos';
import { pedidoEjemplo } from './pedido.ejemplo';

describe('ListaPedidos', () => {
  let pantalla: ComponentFixture<ListaPedidos>;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(ListaPedidos);
  });

  afterEach(() => servidor.verify());

  async function elemento(): Promise<HTMLElement> {
    await pantalla.whenStable();
    return pantalla.nativeElement;
  }

  it('muestra cada pedido con su estado y un enlace a su detalle', async () => {
    servidor
      .expectOne('/api/pedidos')
      .flush([
        pedidoEjemplo({ id: 8, cliente: 'Luis', estado: 'CANCELADO', total: null }),
        pedidoEjemplo({ id: 7 }),
      ]);

    const filas = (await elemento()).querySelectorAll('tbody tr');
    expect(filas).toHaveLength(2);
    expect(filas[0].textContent).toContain('Luis');
    expect(filas[0].textContent).toContain('Cancelado');
    expect(filas[0].textContent).not.toContain('S/');
    expect(filas[1].textContent).toContain('S/ 189.00');
    expect(filas[1].querySelector('a')?.getAttribute('href')).toBe('/pedidos/7');
  });

  it('avisa si todavía no hay pedidos', async () => {
    servidor.expectOne('/api/pedidos').flush([]);

    expect((await elemento()).textContent).toContain('Todavía no hay pedidos');
  });

  it('tras un error permite reintentar', async () => {
    servidor
      .expectOne('/api/pedidos')
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    expect((await elemento()).textContent).toContain('no está respondiendo');

    (await elemento()).querySelector('button')?.click();
    servidor.expectOne('/api/pedidos').flush([pedidoEjemplo()]);

    expect((await elemento()).textContent).toContain('Ana');
    expect((await elemento()).textContent).not.toContain('no está respondiendo');
  });
});

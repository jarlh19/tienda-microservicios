import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';

describe('Rutas', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it.each([
    ['/', '/catalogo', 'Catálogo'],
    ['/no-existe', '/catalogo', 'Catálogo'],
    ['/pedidos', '/pedidos', 'Pedidos'],
    ['/pedidos/nuevo', '/pedidos/nuevo', 'Nuevo pedido'],
  ])('%s abre %s', async (url, destino, titulo) => {
    const navegacion = await RouterTestingHarness.create(url);

    expect(TestBed.inject(Router).url).toBe(destino);
    expect(navegacion.routeNativeElement?.parentElement?.querySelector('h1')?.textContent).toBe(
      titulo,
    );
  });

  it('/pedidos/7 consulta el pedido 7', async () => {
    await RouterTestingHarness.create('/pedidos/7');

    TestBed.inject(HttpTestingController).expectOne('/api/pedidos/7');
  });
});

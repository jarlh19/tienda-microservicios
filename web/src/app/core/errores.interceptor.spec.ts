import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ErrorApi } from './error-api';
import { erroresInterceptor } from './errores.interceptor';

describe('erroresInterceptor', () => {
  let http: HttpClient;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  function pedir(): { error?: ErrorApi } {
    const resultado: { error?: ErrorApi } = {};
    http.get('/api/prueba').subscribe({ error: (error) => (resultado.error = error) });
    return resultado;
  }

  it('de un ProblemDetail del negocio toma el detalle, el código y el pedido', () => {
    const resultado = pedir();

    servidor.expectOne('/api/prueba').flush(
      {
        status: 500,
        detail: 'El pedido 7 quedó a medias',
        codigo: 'SAGA_INTERRUMPIDA',
        pedidoId: 7,
      },
      { status: 500, statusText: 'Internal Server Error' },
    );

    expect(resultado.error).toBeInstanceOf(ErrorApi);
    expect(resultado.error).toMatchObject({
      message: 'El pedido 7 quedó a medias',
      estado: 500,
      codigo: 'SAGA_INTERRUMPIDA',
      pedidoId: 7,
    });
  });

  it('no muestra el detalle en inglés de Spring cuando no trae código', () => {
    const resultado = pedir();

    servidor
      .expectOne('/api/prueba')
      .flush(
        { title: 'Bad Request', status: 400, detail: 'Invalid request content.' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(resultado.error?.message).toContain('datos que no son válidos');
  });

  it('avisa que no hay conexión si la petición no llegó al servidor', () => {
    const resultado = pedir();

    servidor.expectOne('/api/prueba').error(new ProgressEvent('error'));

    expect(resultado.error?.estado).toBe(0);
    expect(resultado.error?.message).toContain('No se pudo conectar');
  });

  it('soporta una respuesta que no es JSON, como la página de error de un proxy', () => {
    const resultado = pedir();

    servidor
      .expectOne('/api/prueba')
      .flush('<h1>502 Bad Gateway</h1>', { status: 502, statusText: 'Bad Gateway' });

    expect(resultado.error?.message).toContain('no está respondiendo');
  });
});

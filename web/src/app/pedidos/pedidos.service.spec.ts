import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ErrorApi } from '../core/error-api';
import { erroresInterceptor } from '../core/errores.interceptor';
import { Pedido, SolicitudPedido } from './pedido';
import { PedidosService } from './pedidos.service';

const SOLICITUD: SolicitudPedido = { cliente: 'Ana', lineas: [{ productoId: 2, cantidad: 1 }] };

describe('PedidosService', () => {
  let servicio: PedidosService;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    servicio = TestBed.inject(PedidosService);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('envía el pedido y devuelve la respuesta', () => {
    let creado: Pedido | undefined;
    servicio.crear(SOLICITUD).subscribe((pedido) => (creado = pedido));

    const peticion = servidor.expectOne({ method: 'POST', url: '/api/pedidos' });
    expect(peticion.request.body).toEqual(SOLICITUD);
    peticion.flush({ id: 1, estado: 'CONFIRMADO' });

    expect(creado).toMatchObject({ id: 1, estado: 'CONFIRMADO' });
  });

  it('lista los pedidos en el orden que manda el servidor', () => {
    let ids: number[] = [];
    servicio.listar().subscribe((pedidos) => (ids = pedidos.map((pedido) => pedido.id)));

    servidor.expectOne({ method: 'GET', url: '/api/pedidos' }).flush([{ id: 2 }, { id: 1 }]);

    expect(ids).toEqual([2, 1]);
  });

  it('si la saga se interrumpe consulta el pedido ya registrado, sin repetir el POST', () => {
    let creado: Pedido | undefined;
    servicio.crear(SOLICITUD).subscribe((pedido) => (creado = pedido));

    servidor
      .expectOne({ method: 'POST', url: '/api/pedidos' })
      .flush(
        { detail: 'Se interrumpió', codigo: 'SAGA_INTERRUMPIDA', pedidoId: 9 },
        { status: 500, statusText: 'Internal Server Error' },
      );
    servidor
      .expectOne({ method: 'GET', url: '/api/pedidos/9' })
      .flush({ id: 9, estado: 'PENDIENTE' });

    expect(creado).toMatchObject({ id: 9, estado: 'PENDIENTE' });
  });

  it('deja pasar los demás errores', () => {
    let error: ErrorApi | undefined;
    servicio.crear(SOLICITUD).subscribe({ error: (e) => (error = e) });

    servidor
      .expectOne('/api/pedidos')
      .flush({ detail: 'Invalid request content.' }, { status: 400, statusText: 'Bad Request' });

    expect(error?.estado).toBe(400);
  });
});

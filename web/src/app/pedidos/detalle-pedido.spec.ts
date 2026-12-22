import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Producto } from '../catalogo/producto';
import { erroresInterceptor } from '../core/errores.interceptor';
import { DetallePedido } from './detalle-pedido';
import { pedidoEjemplo } from './pedido.ejemplo';

const TECLADO: Producto = { id: 2, nombre: 'Teclado', precio: 189, stock: 20 };
const CAIDO = { status: 503, statusText: 'Service Unavailable' };

describe('DetallePedido', () => {
  let pantalla: ComponentFixture<DetallePedido>;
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
    pantalla = TestBed.createComponent(DetallePedido);
  });

  afterEach(() => servidor.verify());

  function abrir(id: string): void {
    pantalla.componentRef.setInput('id', id);
    pantalla.detectChanges();
  }

  const peticionPedido = (id: number | string) => servidor.expectOne(`/api/pedidos/${id}`);
  const peticionProductos = () => servidor.expectOne('/api/inventario/productos');

  async function textoVisible(): Promise<string> {
    await pantalla.whenStable();
    return pantalla.nativeElement.textContent;
  }

  function boton(): HTMLButtonElement | null {
    return pantalla.nativeElement.querySelector('button');
  }

  it('muestra el pedido con el nombre de sus productos', async () => {
    abrir('7');
    peticionPedido(7).flush(pedidoEjemplo());
    peticionProductos().flush([TECLADO]);

    const texto = await textoVisible();
    expect(texto).toContain('Pedido 7');
    expect(texto).toContain('S/ 189.00');
    expect(texto).toContain('Teclado');
    expect(boton()).toBeNull(); // un pedido terminado ya no cambia
  });

  it('si el catálogo falla, muestra igual el pedido', async () => {
    abrir('7');
    peticionPedido(7).flush(pedidoEjemplo());
    peticionProductos().flush(null, CAIDO);

    const texto = await textoVisible();
    expect(texto).toContain('Ana');
    expect(texto).toContain('Producto 2');
  });

  it('un pedido en proceso se puede volver a consultar', async () => {
    abrir('7');
    const motivo = 'PAGOS_NO_DISPONIBLE: timeout';
    peticionPedido(7).flush(pedidoEjemplo({ estado: 'COMPENSANDO', motivo }));
    peticionProductos().flush([TECLADO]);
    expect(await textoVisible()).toContain('Cancelación en proceso');

    boton()!.click();
    peticionPedido(7).flush(pedidoEjemplo({ estado: 'CANCELADO', motivo }));
    peticionProductos().flush([TECLADO]);

    expect(await textoVisible()).toContain('Cancelado');
    expect(await textoVisible()).toContain('No pudimos cobrar');
    expect(boton()).toBeNull();
  });

  it.each([
    ['999', 999, 404],
    ['abc', 'NaN', 400],
  ])('en /pedidos/%s avisa que no existe y no ofrece reintentar', async (ruta, id, status) => {
    abrir(ruta);
    peticionProductos().flush([TECLADO]);
    peticionPedido(id).flush(null, { status, statusText: 'Error' });

    expect(await textoVisible()).toContain('No encontramos ese pedido');
    expect(boton()).toBeNull();
  });

  it('si el servicio falla permite reintentar', async () => {
    abrir('7');
    peticionProductos().flush([TECLADO]);
    peticionPedido(7).flush(null, CAIDO);
    expect(await textoVisible()).toContain('no está respondiendo');

    boton()!.click();
    peticionPedido(7).flush(pedidoEjemplo());
    peticionProductos().flush([TECLADO]);

    expect(await textoVisible()).toContain('Teclado');
  });

  it('al pasar a otro pedido descarta la consulta anterior', async () => {
    abrir('7');
    const anterior = peticionPedido(7);
    peticionProductos();

    abrir('8');
    peticionPedido(8).flush(pedidoEjemplo({ id: 8 }));
    peticionProductos().flush([TECLADO]);

    expect(anterior.cancelled).toBe(true);
    expect(await textoVisible()).toContain('Pedido 8');
  });
});

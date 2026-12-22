import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter } from '@angular/router';

import { Producto } from '../catalogo/producto';
import { erroresInterceptor } from '../core/errores.interceptor';
import { NuevoPedido } from './nuevo-pedido';
import { Pedido } from './pedido';

const PRODUCTOS: Producto[] = [
  { id: 1, nombre: 'Mouse', precio: 45.9, stock: 50 },
  { id: 2, nombre: 'Teclado', precio: 189, stock: 20 },
  { id: 3, nombre: 'Monitor', precio: 649, stock: 0 },
];

describe('NuevoPedido', () => {
  let pantalla: ComponentFixture<NuevoPedido>;
  let servidor: HttpTestingController;
  let cargador: HarnessLoader;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(NuevoPedido);
    cargador = TestbedHarnessEnvironment.loader(pantalla);
  });

  afterEach(() => servidor.verify());

  function abrir(producto?: string): void {
    pantalla.componentRef.setInput('producto', producto);
    pantalla.detectChanges();
    servidor.expectOne('/api/inventario/productos').flush(PRODUCTOS);
  }

  async function escribir(campo: string, texto: string, posicion = 0): Promise<void> {
    const campos = await cargador.getAllHarnesses(MatInputHarness.with({ label: campo }));
    await campos[posicion].setValue(texto);
  }

  async function pulsar(texto: string | RegExp): Promise<void> {
    await (await cargador.getHarness(MatButtonHarness.with({ text: texto }))).click();
  }

  async function errores(): Promise<string[]> {
    const campos = await cargador.getAllHarnesses(MatFormFieldHarness);
    return (await Promise.all(campos.map((campo) => campo.getTextErrors()))).flat();
  }

  async function textoVisible(): Promise<string> {
    await pantalla.whenStable();
    return pantalla.nativeElement.textContent.replace(/\s+/g, ' ');
  }

  async function enviarPedidoValido() {
    abrir('2');
    await escribir('Nombre del cliente', 'Ana');
    await pulsar('Enviar pedido');
    return servidor.expectOne({ method: 'POST', url: '/api/pedidos' });
  }

  it('no envía un formulario vacío y marca lo que falta', async () => {
    abrir();

    await pulsar('Enviar pedido');

    expect(await errores()).toEqual(['Escribe el nombre del cliente.', 'Elige un producto.']);
    servidor.expectNone('/api/pedidos');
  });

  it('no acepta un nombre hecho solo de espacios', async () => {
    abrir('2');
    await escribir('Nombre del cliente', '   ');

    await pulsar('Enviar pedido');

    expect(await errores()).toEqual(['Escribe el nombre del cliente.']);
  });

  it.each([
    ['', 'Escribe un entero desde 1.'],
    ['0', 'Escribe un entero desde 1.'],
    ['-1', 'Escribe un entero desde 1.'],
    ['1.5', 'Escribe un entero desde 1.'],
    ['21', 'Solo hay 20.'],
  ])('rechaza la cantidad "%s"', async (cantidad, mensaje) => {
    abrir('2');
    await escribir('Nombre del cliente', 'Ana');
    await escribir('Cantidad', cantidad);

    await pulsar('Enviar pedido');

    expect(await errores()).toEqual([mensaje]);
  });

  it('vuelve a validar la cantidad si cambia el producto', async () => {
    abrir('1');
    await escribir('Nombre del cliente', 'Ana');
    await escribir('Cantidad', '30');
    expect(await errores()).toEqual([]);

    const producto = await cargador.getHarness(MatSelectHarness);
    await producto.clickOptions({ text: /Teclado/ });
    await pulsar('Enviar pedido');

    expect(await errores()).toEqual(['Solo hay 20.']);
  });

  it('no deja elegir un producto agotado ni repetir uno ya elegido', async () => {
    abrir('1');
    await pulsar('Agregar otro producto');

    const [, segundo] = await cargador.getAllHarnesses(MatSelectHarness);
    await segundo.open();
    const opciones = await segundo.getOptions();
    const deshabilitadas = await Promise.all(opciones.map((opcion) => opcion.isDisabled()));

    expect(deshabilitadas).toEqual([true, false, true]);
  });

  it('suma el total y envía las líneas con el nombre sin espacios sobrantes', async () => {
    abrir('2');
    await escribir('Nombre del cliente', '  Ana ');
    await pulsar('Agregar otro producto');
    const [, segundo] = await cargador.getAllHarnesses(MatSelectHarness);
    await segundo.clickOptions({ text: /Mouse/ });
    await escribir('Cantidad', '2', 1);

    expect(await textoVisible()).toContain('S/ 280.80');
    await pulsar('Enviar pedido');

    const peticion = servidor.expectOne({ method: 'POST', url: '/api/pedidos' });
    expect(peticion.request.body).toEqual({
      cliente: 'Ana',
      lineas: [
        { productoId: 2, cantidad: 1 },
        { productoId: 1, cantidad: 2 },
      ],
    });
  });

  it('mientras envía, el botón queda bloqueado para no duplicar el pedido', async () => {
    await enviarPedidoValido();

    const boton = await cargador.getHarness(MatButtonHarness.with({ text: 'Enviando…' }));

    expect(await boton.isDisabled()).toBe(true);
  });

  it('muestra el pedido confirmado con lo cobrado', async () => {
    const peticion = await enviarPedidoValido();
    peticion.flush(pedido({ estado: 'CONFIRMADO', total: 189 }));

    expect(await textoVisible()).toMatch(/Pedido 7\s*Confirmado/);
    expect(await textoVisible()).toContain('Cobramos S/ 189.00');
  });

  it('muestra por qué se canceló', async () => {
    const peticion = await enviarPedidoValido();
    peticion.flush(pedido({ estado: 'CANCELADO', motivo: 'PAGO_RECHAZADO: Fondos insuficientes' }));

    expect(await textoVisible()).toMatch(/Pedido 7\s*Cancelado/);
    expect(await textoVisible()).toContain('Fondos insuficientes');
  });

  it('si el servidor falla sin decir qué pasó, pide revisar antes de reenviar', async () => {
    const peticion = await enviarPedidoValido();
    peticion.flush(null, { status: 500, statusText: 'Internal Server Error' });

    expect(await textoVisible()).toContain('No sabemos si tu pedido llegó a registrarse');
  });

  it('para otro pedido vuelve a pedir el stock y limpia el formulario', async () => {
    const peticion = await enviarPedidoValido();
    peticion.flush(pedido({ estado: 'CONFIRMADO', total: 189 }));
    await pulsar('Crear otro pedido');
    servidor.expectOne('/api/inventario/productos').flush(PRODUCTOS);

    const cliente = await cargador.getHarness(
      MatInputHarness.with({ label: 'Nombre del cliente' }),
    );
    expect(await cliente.getValue()).toBe('');
    expect(await errores()).toEqual([]);
  });

  it('si no carga el catálogo lo avisa y permite reintentar', async () => {
    pantalla.detectChanges();
    servidor
      .expectOne('/api/inventario/productos')
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    expect(await textoVisible()).toContain('no está respondiendo');

    await pulsar('Reintentar');
    servidor.expectOne('/api/inventario/productos').flush(PRODUCTOS);

    expect(await cargador.hasHarness(MatSelectHarness)).toBe(true);
  });
});

function pedido(cambios: Partial<Pedido>): Pedido {
  return {
    id: 7,
    cliente: 'Ana',
    estado: 'PENDIENTE',
    total: null,
    motivo: null,
    lineas: [{ productoId: 2, cantidad: 1 }],
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
    ...cambios,
  };
}

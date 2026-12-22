import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { erroresInterceptor } from '../core/errores.interceptor';
import { Catalogo } from './catalogo';
import { Producto } from './producto';

const MOUSE: Producto = { id: 1, nombre: 'Mouse inalámbrico', precio: 45.9, stock: 50 };
const TECLADO: Producto = { id: 2, nombre: 'Teclado mecánico', precio: 189, stock: 0 };

describe('Catalogo', () => {
  let pantalla: ComponentFixture<Catalogo>;
  let servidor: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(Catalogo);
    pantalla.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    servidor.verify();
  });

  function escribir(texto: string): void {
    const campo: HTMLInputElement = pantalla.nativeElement.querySelector('input');
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
  }

  function peticion(nombre: string | null) {
    return servidor.expectOne((r) => r.params.get('nombre') === nombre);
  }

  function textoVisible(): string {
    pantalla.detectChanges();
    return pantalla.nativeElement.textContent;
  }

  it('al entrar carga todo el catálogo y marca los agotados', () => {
    peticion(null).flush([MOUSE, TECLADO]);

    expect(textoVisible()).toContain('Mouse inalámbrico');
    expect(textoVisible()).toContain('S/ 45.90');
    expect(textoVisible()).toContain('Agotado');
  });

  it('espera a que se deje de escribir y envía una sola búsqueda (debounceTime)', () => {
    peticion(null).flush([MOUSE, TECLADO]);

    escribir('t');
    vi.advanceTimersByTime(100);
    escribir('te');
    vi.advanceTimersByTime(299);
    servidor.expectNone((r) => r.params.has('nombre'));

    vi.advanceTimersByTime(1);
    peticion('te').flush([TECLADO]);

    expect(textoVisible()).not.toContain('Mouse');
  });

  it('no repite la búsqueda si el texto termina igual (distinctUntilChanged)', () => {
    peticion(null).flush([MOUSE]);

    escribir('mouse');
    vi.advanceTimersByTime(300);
    peticion('mouse').flush([MOUSE]);

    escribir('mouse ');
    vi.advanceTimersByTime(300);
    // servidor.verify() falla si salió otra petición.
  });

  it('cancela la búsqueda anterior si llega una nueva (switchMap)', () => {
    peticion(null).flush([]);

    escribir('mouse');
    vi.advanceTimersByTime(300);
    const lenta = peticion('mouse');

    escribir('teclado');
    vi.advanceTimersByTime(300);
    peticion('teclado').flush([TECLADO]);

    expect(lenta.cancelled).toBe(true);
    expect(textoVisible()).toContain('Teclado mecánico');
  });

  it('avisa cuando nada coincide', () => {
    peticion(null).flush([MOUSE]);

    escribir('silla');
    vi.advanceTimersByTime(300);
    peticion('silla').flush([]);

    expect(textoVisible()).toContain('No hay productos que coincidan con «silla»');
  });

  it('tras un error muestra el mensaje y permite reintentar', () => {
    peticion(null).flush(null, { status: 503, statusText: 'Service Unavailable' });
    expect(textoVisible()).toContain('no está respondiendo');

    pantalla.nativeElement.querySelector('button').click();
    peticion(null).flush([MOUSE]);

    expect(textoVisible()).toContain('Mouse inalámbrico');
    expect(textoVisible()).not.toContain('no está respondiendo');
  });
});

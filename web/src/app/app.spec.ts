import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';

describe('Rutas', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it.each(['/', '/no-existe'])('%s lleva al catálogo', async (url) => {
    const navegacion = await RouterTestingHarness.create(url);

    expect(TestBed.inject(Router).url).toBe('/catalogo');
    expect(navegacion.routeNativeElement?.querySelector('h1')?.textContent).toBe('Catálogo');
  });
});

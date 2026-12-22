import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  merge,
  of,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';

import { ErrorApi } from '../core/error-api';
import { SolesPipe } from '../core/soles.pipe';
import { Producto } from './producto';
import { ProductosService } from './productos.service';

@Component({
  selector: 'app-catalogo',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
    SolesPipe,
  ],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.scss',
})
export class Catalogo {
  private readonly servicio = inject(ProductosService);

  protected readonly columnas = ['nombre', 'precio', 'stock', 'pedir'];
  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly reintentar = new Subject<void>();

  protected readonly productos = signal<Producto[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  /** Texto de la última búsqueda enviada, para el aviso de "sin resultados". */
  protected readonly buscado = signal('');

  constructor() {
    const textoEscrito = this.busqueda.valueChanges.pipe(
      debounceTime(300),
      map((texto) => texto.trim()),
      startWith(''), // carga el catálogo completo al entrar
      distinctUntilChanged(),
    );
    const textoAlReintentar = this.reintentar.pipe(map(() => this.busqueda.value.trim()));

    merge(textoEscrito, textoAlReintentar)
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.error.set('');
        }),
        switchMap((texto) =>
          this.servicio.buscar(texto).pipe(
            // El error se atiende aquí adentro: si llegara afuera, la búsqueda dejaría de funcionar.
            catchError((error: ErrorApi) => {
              this.error.set(error.message);
              return of([]);
            }),
            tap(() => this.buscado.set(texto)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((productos) => {
        this.productos.set(productos);
        this.cargando.set(false);
      });
  }
}

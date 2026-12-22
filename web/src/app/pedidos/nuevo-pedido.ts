import { Component, computed, ElementRef, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Producto } from '../catalogo/producto';
import { ProductosService } from '../catalogo/productos.service';
import { ErrorApi } from '../core/error-api';
import { SolesPipe } from '../core/soles.pipe';
import { EtiquetaEstado } from './etiqueta-estado';
import { MensajeEstado } from './mensaje-estado';
import { LineaPedido, Pedido } from './pedido';
import { PedidosService } from './pedidos.service';
import { stockSuficiente } from './stock.validator';

type LineaForm = FormGroup<{
  productoId: FormControl<number | null>;
  cantidad: FormControl<number | null>;
}>;

@Component({
  selector: 'app-nuevo-pedido',
  imports: [
    EtiquetaEstado,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MensajeEstado,
    ReactiveFormsModule,
    RouterLink,
    SolesPipe,
  ],
  templateUrl: './nuevo-pedido.html',
  styleUrl: './nuevo-pedido.scss',
})
export class NuevoPedido implements OnInit {
  private readonly servicioProductos = inject(ProductosService);
  private readonly servicioPedidos = inject(PedidosService);
  private readonly elemento: ElementRef<HTMLElement> = inject(ElementRef);

  /** Producto elegido en el catálogo; llega en la URL (?producto=2). */
  readonly producto = input<string>();

  protected readonly productos = signal<Producto[]>([]);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal('');
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal('');
  protected readonly resultado = signal<Pedido | null>(null);

  protected readonly formulario = new FormGroup({
    cliente: new FormControl('', {
      nonNullable: true,
      // El patrón exige algo distinto de espacios: "required" acepta "   ", y el servidor no.
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)],
    }),
    lineas: new FormArray<LineaForm>([]),
  });

  private readonly valores = toSignal(this.formulario.valueChanges);

  /** Total estimado con los precios del catálogo; el definitivo lo calcula inventario. */
  protected readonly total = computed(() => {
    const lineas = this.valores()?.lineas ?? [];
    return this.lineas.valid
      ? lineas.reduce((suma, linea) => suma + this.precioDe(linea.productoId) * linea.cantidad!, 0)
      : null;
  });

  ngOnInit(): void {
    this.empezar();
  }

  protected get lineas(): FormArray<LineaForm> {
    return this.formulario.controls.lineas;
  }

  /** Vuelve a pedir los productos, porque el stock cambia con cada pedido, y limpia el formulario. */
  protected empezar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.errorEnvio.set('');
    this.resultado.set(null);

    this.servicioProductos
      .buscar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (productos) => {
          this.productos.set(productos);
          this.formulario.reset();
          this.lineas.clear();
          this.agregarLinea(this.productoDeLaUrl());
        },
        error: (error: ErrorApi) => this.errorCarga.set(error.message),
      });
  }

  protected agregarLinea(productoId: number | null = null): void {
    this.lineas.push(
      new FormGroup({
        productoId: new FormControl(productoId, Validators.required),
        cantidad: new FormControl<number | null>(1, [
          Validators.required,
          Validators.min(1),
          Validators.pattern(/^\d+$/),
          stockSuficiente((id) => this.buscarProducto(id)?.stock),
        ]),
      }),
    );
  }

  /** Un producto va en una sola línea: si se repite, basta con subir la cantidad. */
  protected elegidoEnOtraLinea(productoId: number, linea: LineaForm): boolean {
    return this.lineas.controls.some(
      (otra) => otra !== linea && otra.controls.productoId.value === productoId,
    );
  }

  protected quedanProductos(): boolean {
    return this.lineas.length < this.productos().filter((producto) => producto.stock > 0).length;
  }

  protected enviar(): void {
    if (this.enviando()) {
      return;
    }
    if (this.formulario.invalid) {
      this.elemento.nativeElement
        .querySelector<HTMLElement>('[formControlName].ng-invalid')
        ?.focus();
      return;
    }

    this.enviando.set(true);
    this.errorEnvio.set('');
    const { cliente, lineas } = this.formulario.getRawValue();

    // Sin takeUntilDestroyed a propósito: salir de la página no debe cancelar un pedido ya enviado.
    this.servicioPedidos
      .crear({ cliente: cliente.trim(), lineas: lineas as LineaPedido[] })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (pedido) => this.resultado.set(pedido),
        error: (error: ErrorApi) => this.errorEnvio.set(mensajeDeEnvio(error)),
      });
  }

  private productoDeLaUrl(): number | null {
    const producto = this.buscarProducto(Number(this.producto()));
    return producto && producto.stock > 0 ? producto.id : null;
  }

  private buscarProducto(id: number): Producto | undefined {
    return this.productos().find((producto) => producto.id === id);
  }

  private precioDe(productoId?: number | null): number {
    return productoId == null ? 0 : (this.buscarProducto(productoId)?.precio ?? 0);
  }
}

/** Sin una respuesta clara no se sabe si el pedido se guardó: reenviarlo podría duplicarlo. */
function mensajeDeEnvio(error: ErrorApi): string {
  const respuestaIncierta = error.estado === 0 || error.estado >= 500;
  return respuestaIncierta
    ? 'No sabemos si tu pedido llegó a registrarse. Revisa la lista de pedidos antes de enviarlo de nuevo.'
    : error.message;
}

import { Pedido } from './pedido';

/** Pedido de ejemplo para las pruebas; cada una cambia solo lo que le importa. */
export function pedidoEjemplo(cambios: Partial<Pedido> = {}): Pedido {
  return {
    id: 7,
    cliente: 'Ana',
    estado: 'CONFIRMADO',
    total: 189,
    motivo: null,
    lineas: [{ productoId: 2, cantidad: 1 }],
    creadoEn: '2026-01-01T00:00:00Z',
    actualizadoEn: '2026-01-01T00:00:00Z',
    ...cambios,
  };
}

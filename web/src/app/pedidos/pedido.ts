export type EstadoPedido =
  'PENDIENTE' | 'STOCK_RESERVADO' | 'CONFIRMADO' | 'COMPENSANDO' | 'CANCELADO';

export interface LineaPedido {
  productoId: number;
  cantidad: number;
}

export interface SolicitudPedido {
  cliente: string;
  lineas: LineaPedido[];
}

export interface Pedido {
  id: number;
  cliente: string;
  estado: EstadoPedido;
  /** Es null si no se llegó a reservar el stock, porque el total lo calcula inventario. */
  total: number | null;
  /** Por qué se canceló, con el formato "CODIGO: detalle". */
  motivo: string | null;
  lineas: LineaPedido[];
  creadoEn: string;
  actualizadoEn: string;
}

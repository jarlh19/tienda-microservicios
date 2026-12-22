/**
 * Error que ya pasó por el interceptor: trae un mensaje listo para mostrar y, si el servidor lo
 * envió, el código de negocio.
 */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
    readonly codigo?: string,
    readonly pedidoId?: number,
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
  }
}

/** Formato ProblemDetail (RFC 7807) que envían los servicios, con sus campos propios. */
export interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
  codigo?: string;
  pedidoId?: number;
}

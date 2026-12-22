import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

import { ErrorApi, ProblemDetail } from './error-api';

/** Convierte cualquier error HTTP en un ErrorApi, para que las pantallas no lean la respuesta cruda. */
export const erroresInterceptor: HttpInterceptorFn = (peticion, siguiente) =>
  siguiente(peticion).pipe(
    catchError((error: unknown) =>
      throwError(() => (error instanceof HttpErrorResponse ? aErrorApi(error) : error)),
    ),
  );

function aErrorApi(respuesta: HttpErrorResponse): ErrorApi {
  const problema = leerProblema(respuesta.error);

  // Con "codigo" el error es del negocio y su detalle está escrito para el usuario. Sin "codigo"
  // lo generó Spring o el gateway, en inglés y con términos técnicos: se usa un mensaje propio.
  const mensaje =
    problema.codigo && problema.detail ? problema.detail : mensajePorEstado(respuesta.status);

  return new ErrorApi(mensaje, respuesta.status, problema.codigo, problema.pedidoId);
}

/** El cuerpo puede no ser un ProblemDetail: por ejemplo, texto o HTML si falla el proxy. */
function leerProblema(cuerpo: unknown): ProblemDetail {
  return typeof cuerpo === 'object' && cuerpo !== null ? cuerpo : {};
}

function mensajePorEstado(estado: number): string {
  switch (estado) {
    case 0:
      return 'No se pudo conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.';
    case 400:
      return 'Hay datos que no son válidos. Revísalos e inténtalo de nuevo.';
    case 404:
      return 'No encontramos lo que buscas.';
    default:
      return 'La tienda no está respondiendo. Inténtalo de nuevo en unos segundos.';
  }
}

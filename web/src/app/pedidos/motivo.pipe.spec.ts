import { MotivoPipe } from './motivo.pipe';

describe('MotivoPipe', () => {
  const pipe = new MotivoPipe();

  it('muestra el detalle cuando está escrito para el usuario', () => {
    expect(
      pipe.transform('PAGO_RECHAZADO: Fondos insuficientes: el monto supera el límite de 1000.00'),
    ).toBe('Fondos insuficientes: el monto supera el límite de 1000.00');
  });

  it('cambia los detalles técnicos por una frase propia', () => {
    const frase = pipe.transform('PAGOS_NO_DISPONIBLE: ConnectException: Connection refused');

    expect(frase).toContain('No pudimos cobrar');
    expect(frase).not.toContain('Exception');
  });

  it('deja igual un motivo sin código', () => {
    expect(pipe.transform('Cancelado')).toBe('Cancelado');
  });
});

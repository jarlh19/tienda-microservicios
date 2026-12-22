# Tienda con microservicios

[English](README.md) · **Español**

[![CI](https://github.com/jarlh19/tienda-microservicios/actions/workflows/ci.yml/badge.svg)](https://github.com/jarlh19/tienda-microservicios/actions/workflows/ci.yml)

Una tienda simple dividida en microservicios con **Spring Boot 3.5** y **Spring Cloud 2025.0**, con
una web en **Angular 21** para ver el catálogo, crear pedidos y seguir su estado. Muestra cuatro
patrones con casos que se pueden reproducir: **Config Server**, **API Gateway**, **Circuit Breaker**
(Resilience4j) y **Saga** orquestada con compensaciones.

```
                         ┌──────────────┐
 web :8090 (Angular) ───▶│   gateway    │ :8080   Spring Cloud Gateway
                         └──────┬───────┘
              ┌─────────────────┼──────────────────┐
              ▼                 ▼                  ▼
     ┌────────────────┐ ┌────────────────┐ ┌────────────────┐
     │ pedidos :8081  │ │ inventario     │ │ pagos :8083    │
     │ orquesta la    │─▶ :8082          │ │                │
     │ saga           │ │ reservar /     │ │ cobrar /       │
     │ circuit breaker│─┼────────────────┼─▶ reembolsar     │
     └───────┬────────┘ └───────┬────────┘ └───────┬────────┘
             ▼                  ▼                  ▼
          [pedidos]       [inventario]          [pagos]        una base por servicio (PostgreSQL)

     config-server :8888 ◀── config-repo/   configuración de todos los servicios
```

## Qué hace cada pieza

| Servicio | Puerto | Responsabilidad |
|---|---|---|
| `web` | 8090 | Interfaz en Angular. nginx la sirve y pasa `/api` al gateway |
| `config-server` | 8888 | Entrega a cada servicio su configuración desde `config-repo/` |
| `gateway` | 8080 | Puerta de entrada única; enruta `/api/pedidos` y las consultas (GET) de `/api/inventario` y `/api/pagos` |
| `pedidos-service` | 8081 | Crea pedidos y orquesta la saga: reservar stock → cobrar |
| `inventario-service` | 8082 | Catálogo y reservas de stock (con su compensación: liberar) |
| `pagos-service` | 8083 | Cobros (con su compensación: reembolsar). Rechaza montos mayores a 1000 |


## Tecnologías

Java 21 · Spring Boot 3.5 · Spring Cloud Config · Spring Cloud Gateway · Resilience4j · Spring Data
JPA · PostgreSQL 16 · Lombok · springdoc-openapi (Swagger) · JUnit 5 · Mockito · Angular 21 · Angular
Material · RxJS · Vitest · nginx · Docker Compose · GitHub Actions

## Cómo levantarlo

Solo hace falta Docker:

```bash
docker compose up --build -d
```

Cuando termine, abre **http://localhost:8090**.

La primera vez tarda unos minutos porque compila los cinco servicios y la web. Después arranca en menos
de un minuto; `pedidos-service` es el último en quedar listo. Mientras tanto, la web avisa que la tienda
no está respondiendo y deja reintentar. Para comprobar que todo está arriba:

```bash
curl http://localhost:8081/actuator/health
curl http://localhost:8080/api/inventario/productos
```

El primero debe responder `"status":"UP"`. Si un pedido por el gateway devuelve 500 en los primeros
segundos, es porque pedidos todavía está arrancando.

Para apagarlo: `docker compose down` (agrega `-v` para borrar también los datos).

**Swagger** de cada servicio: http://localhost:8081/swagger-ui.html (pedidos),
http://localhost:8082/swagger-ui.html (inventario) y http://localhost:8083/swagger-ui.html (pagos).

## La web

- **Catálogo:** busca mientras se escribe, sin distinguir tildes ni mayúsculas. Espera a que se deje de
  escribir y cancela la búsqueda anterior si llega una nueva.
- **Nuevo pedido:** formulario reactivo con varias líneas y validaciones, entre ellas una propia que
  compara la cantidad con el stock. Al enviarlo muestra el estado final y, si se canceló, por qué.
- **Pedidos:** lista y detalle. Un pedido que se está compensando se puede volver a consultar.

Un interceptor convierte los errores (ProblemDetail, RFC 7807) en mensajes para el usuario. Si la saga
se interrumpe, la web consulta el pedido que ya quedó registrado en vez de repetir el envío.

Para trabajar en la web con recarga automática, con los servicios ya levantados y Node 24:

```bash
cd web
npm ci
npm start
```

Queda en http://localhost:4200 y pasa `/api` al gateway (`proxy.conf.json`).

## Cómo ver cada patrón funcionando

Los pedidos de abajo también se pueden crear desde la web. Los comandos van por el gateway (puerto
8080). En Windows, córrelos en Git Bash. El catálogo inicial tiene mouse (S/ 45.90), teclado
(S/ 189.00), monitor (S/ 649.00) y laptop (S/ 2899.00).

### Saga: pedido confirmado

```bash
curl -X POST http://localhost:8080/api/pedidos -H "Content-Type: application/json" \
  -d '{"cliente":"Ana","lineas":[{"productoId":2,"cantidad":1},{"productoId":1,"cantidad":2}]}'
```

Responde `"estado": "CONFIRMADO"` con `"total": 280.80`, y el stock del teclado y del mouse baja.

### Saga: pago rechazado y compensación

La laptop cuesta más que el límite de pagos (1000). Se reserva el stock, el cobro se rechaza y la
saga **libera la reserva**:

```bash
curl -X POST http://localhost:8080/api/pedidos -H "Content-Type: application/json" \
  -d '{"cliente":"Luis","lineas":[{"productoId":4,"cantidad":1}]}'
```

Responde `"estado": "CANCELADO"` con `"motivo": "PAGO_RECHAZADO: ..."`. El stock de la laptop vuelve
a 3, y `GET /api/inventario/reservas/{id}` muestra la reserva en `LIBERADA`.

### Saga: sin stock

```bash
curl -X POST http://localhost:8080/api/pedidos -H "Content-Type: application/json" \
  -d '{"cliente":"Rosa","lineas":[{"productoId":1,"cantidad":60}]}'
```

Se cancela con `STOCK_INSUFICIENTE` sin intentar el cobro: no hubo pasos que deshacer.

### Circuit breaker

Apaga inventario y manda tres pedidos:

```bash
docker compose stop inventario-service
curl -X POST http://localhost:8080/api/pedidos -H "Content-Type: application/json" \
  -d '{"cliente":"Ana","lineas":[{"productoId":3,"cantidad":1}]}'
```

- Los dos primeros quedan en `COMPENSANDO` con `LIBERAR_STOCK` pendiente: la petición salió y no se
  sabe si la reserva llegó a hacerse, así que hay que liberarla cuando inventario vuelva.
- Con tres fallas el circuito se abre. El tercero se cancela al instante con
  `circuito abierto, la llamada no se intentó`.

El estado del circuito se ve en `http://localhost:8081/actuator/circuitbreakers`. Ahora prende
inventario:

```bash
docker compose start inventario-service
```

En menos de un minuto, sin intervenir: el circuito pasa a `HALF_OPEN` y luego a `CLOSED`, los
pedidos pendientes terminan en `CANCELADO` y un pedido nuevo vuelve a confirmarse.

### Compensación que se reintenta

```bash
docker compose stop pagos-service
curl -X POST http://localhost:8080/api/pedidos -H "Content-Type: application/json" \
  -d '{"cliente":"Luis","lineas":[{"productoId":2,"cantidad":2}]}'
docker compose start pagos-service
```

El stock se libera de inmediato, pero el reembolso queda pendiente (`REEMBOLSAR_PAGO`) porque pagos
no responde. Cuando pagos vuelve, el proceso de reintentos lo completa y el pedido pasa a `CANCELADO`.
El pago queda `ANULADO`: si ese cobro llegara tarde, no se aprobaría.

### Config Server

```bash
curl http://localhost:8888/pagos-service/default
```

Muestra la configuración que recibe pagos (`pagos-service.yml` más la común `application.yml`).
Para cambiar el límite de aprobación, edita `config-repo/pagos-service.yml` y reinicia solo ese
servicio con `docker compose restart pagos-service`. No hace falta recompilar.

### Gateway

```bash
curl http://localhost:8080/actuator/gateway/routes
```

Lista las rutas cargadas. Cada respuesta que pasa por el gateway trae la cabecera
`X-Servido-Por: gateway`. De inventario y pagos solo se publican las consultas (GET): reservar,
liberar, cobrar y reembolsar los llama pedidos-service por dentro, así que un
`POST /api/pagos/1/reembolso` por el gateway responde 404.

## Pruebas

```bash
mvn verify
```

Requiere Java 21 y Maven. Son 48 pruebas que no necesitan Docker (usan H2 en memoria y servidores
HTTP falsos):

- **Saga** (`SagaPedidoTest`, `PedidoTest`): todos los caminos. Confirmado, sin stock, pago
  rechazado, circuito abierto, inventario sin respuesta, pagos sin respuesta (reembolsa y luego
  libera, en ese orden), compensación que falla y se reintenta, saga interrumpida y error inesperado
  (responde con el id del pedido). También comprueba que el proceso de reintentos no pisa una
  compensación que todavía está en curso.
- **Circuit breaker** (`CircuitBreakerTest`): contra un inventario falso. Tres errores abren el
  circuito y la cuarta llamada ni sale; un 409 de negocio no lo abre; un 400 por contrato roto no se
  confunde con falta de stock; una respuesta lenta cuenta como falla por timeout.
- **Idempotencia** (`ReservaServiceTest`, `PagoApiTest`): reservar, liberar, cobrar y reembolsar dos
  veces no duplica nada, y una operación que llega después de su compensación se rechaza.
- **Consultas** (`PedidoServiceTest`): cuenta las consultas con las estadísticas de Hibernate. Listar
  pedidos trae las líneas en una sola consulta, sin el problema N+1.
- **Gateway** (`EnrutamientoTest`): las rutas reales de `config-repo/gateway.yml`, incluido que las
  operaciones de la saga no se publican. **Config Server** (`ConfigServerApplicationTest`).

Las de la web son 50 y tampoco necesitan los servicios:

```bash
cd web
npm ci
npm test -- --watch=false
```

Cubren los servicios HTTP, el interceptor de errores, la búsqueda (espera, repetidos y cancelación), las
validaciones del formulario, la lista, el detalle y las rutas.

GitHub Actions corre todas las pruebas y construye las imágenes en cada push (`.github/workflows/ci.yml`).

## Estructura

```
config-repo/            configuración de todos los servicios (la sirve config-server)
config-server/          Spring Cloud Config Server
gateway/                Spring Cloud Gateway
inventario-service/     productos y reservas de stock
pagos-service/          cobros y reembolsos
pedidos-service/        pedidos y orquestador de la saga
  client/               InventarioClient y PagosClient, con @CircuitBreaker
  service/SagaPedido    los pasos de la saga y sus compensaciones
  service/ReintentosSaga  reintenta compensaciones y retoma sagas interrumpidas
web/                    interfaz en Angular
  src/app/core/         interceptor de errores y formato de montos
  src/app/catalogo/     catálogo con búsqueda
  src/app/pedidos/      formulario, lista y detalle de pedidos
docker-compose.yml      PostgreSQL + los cinco servicios + la web
```

# aperture-2026

Repositorio para Trabajo Final Integrador

### Integrantes

1. Leon Gabriel Martinez Aquino
2. Guia Leandro Emanuel
3. Lubo Jonathan Nahuel (Líder, dueño del repositorio)

## Responsabilidades del equipo

Tabla provisoria con distribución inicial de tareas. Está armada en formato compatible con la consigna del PDF y los datos son mockeados por ahora.

| Apellidos y nombres     | Módulos (objetivos) a desarrollar                                                                                                                                         | Fecha de inicio de la tarea | Fecha de finalización de la tarea | Branch (si posee)                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------- | ----------------------------------------- |
| Jonathan N. Lubo        | Creación del repositorio                                                                                                                                                  | 31/03/2026                  | 31/03/2026                        | `master`                                  |
| Leandro E. Guia         | Scaffoldin del proyecto en Angular con funciones básicas de login integrado con Supabase                                                                                  | 31/03/2026                  | 31/03/2026                        | `feature/login`                           |
| Leandro E. Guia         | Implementacion de RouteGuards para las rutas de login y home. Nuevo servicio para autenticacion. UI provisional para manejo de sesión y visualización del usuario actual. | 01/04/2026                  | 02/04/2026                        | `feature/login`                           |
| Leandro E. Guia         | Implementación de SplashScreen estática y dinámica                                                                                                                        | 03/04/2026                  | 07/04/2026                        | `feature/splash-screen`                   |
| Jonathan N. Lubo        | Refactorización de código e implementación front-end del login                                                                                                            | 04/04/2026                  | 08/04/2026                        | `feature/login`                           |
| Leandro E. Guia         | Integración de Login y SplashScreen                                                                                                                                       | 09/04/2026                  | 10/04/2026                        | `integration/login-splash`                |
| Leandro E. Guia         | Integración de Login y SplashScreen                                                                                                                                       | 09/04/2026                  | 10/04/2026                        | `integration/login-splash`                |
| Leandro E. Guia         | Corrección de Splash screen estática para que mantenga su color cuando el dispositivo tenga modo oscuro por defecto                                                       | 13/04/2026                  | 13/04/2026                        | `feature/splash-screen`                   |
| Leandro E. Guia         | Corrección en Splash dinámico para mejorar el tamaño de los nombres                                                                                                       | 13/04/2026                  | 13/04/2026                        | `feature/splash-screen`                   |
| Jonathan N. Lubo        | Mejoras en Login page y refactor de botones para inicio de sesión rápido                                                                                                  | 14/04/2026                  | 15/04/2026                        | `feature/login-improvements`              |
| Jonathan N. Lubo        | Refactorización de Home page y creacion de componentes reutilizables para el uso en acciones de los usuarios                                                              | 15/04/2026                  | 16/04/2026                        | `feature/improve-home`                    |
| Leon G. Martinez Aquino | Desarrollo de funcionalidad para agregar nuevo empleado siendo usuario con perfil "dueño" o "supervisor".                                                                 | 13/04/2026                  | 15/04/2026                        | `feature/1-and-5`                         |
| Leon G. Martinez Aquino | Desarrollo de funcionalidad para crear un cliente registrado siendo usuario con perfil "cliente" o "metre".                                                               | 15/04/2026                  | 17/04/2026                        | `feature/1-and-5`                         |
| Leandro E. Guia         | Desarrollo de funcionalidad para agregar un nuevo plato siendo usuario con perfil "cocinero".                                                                             | 14/04/2026                  | 18/04/2026                        | `feature/dish-drink-creator`              |
| Leandro E. Guia         | Desarrollo de funcionalidad para agregar un nuevo plato siendo usuario con perfil "cocinero".                                                                             | 14/04/2026                  | 18/04/2026                        | `feature/dish-drink-creator`              |
| Leandro E. Guia         | Desarrollo de funcionalidad para agregar una nueva bebida siendo usuario con perfil "cantinero".                                                                          | 14/04/2026                  | 18/04/2026                        | `feature/dish-drink-creator`              |
| Leandro E. Guia         | Integración de OneSignal para notificaciones push. Creación del servicio notificationService.                                                                             | 20/04/2026                  | 21/04/2026                        | `feature/push-oneS`                       |
| Leon G. Martinez Aquino | Implementación de spinner con logo de la app para todas las cargas.                                                                                                       | 19/04/2026                  | 19/04/2026                        | `feature/1-and-5`                         |
| Leon G. Martinez Aquino | Implementación de servicio para lectura de códigos QRs                                                                                                                    | 19/04/2026                  | 20/04/2026                        | `feature/1-and-5`                         |
| Leon G. Martinez Aquino | Implementación de servicio reutilizable para feedback del usuario (vibracion en errores, toast para mensajes en app y manejo de esperas)                                  | 21/04/2026                  | 22/04/2026                        | `feature/1-and-5`                         |
| Leandro E. Guia         | Implementación de servicio para manejo de cámara                                                                                                                          | 19/04/2026                  | 19/04/2026                        | `feature/dish-drink-creator`              |
| Leandro E. Guia         | Implementación de servicio para manejo de storage en Supabase                                                                                                             | 20/04/2026                  | 20/04/2026                        | `feature/dish-drink-creator`              |
| Leandro E. Guia         | Implementación de backend, estructuras y servicios para alta de plato y bebida                                                                                            | 21/04/2026                  | 23/04/2026                        | `feature/dish-drink-creator`              |
| Jonathan N. Lubo        | Creación de componentes reutilizables para estandarización de UI.                                                                                                         | 19/04/2026                  | 20/04/2026                        | `feature/ui-improvements-and-validations` |
| Jonathan N. Lubo        | Mejora de UX/UI en pantallas de altas (empleados, platos y bebidas)                                                                                                       | 20/04/2026                  | 22/04/2026                        | `feature/ui-improvements-and-validations` |
| Jonathan N. Lubo        | Implementación de sonido para inicio y cierre de app, uso de servicio de feedback en pantallas faltantes y validaciones de formularios.                                   | 22/04/2026                  | 23/04/2026                        | `feature/ui-improvements-and-validations` |
| Leandro E. Guia         | Envío de notificaciones a administradores y supervisores para aceptación al registrarse un nuevo cliente                                                                  | 28/04/2026                  | 29/04/2026                        | `feat/push-on-registration`               |
| Leandro E. Guia         | Creación del servicio diningSessionService y creación del orquestador session-orquestator                                                                                 | 03/05/2026                  | 04/05/2026                        | `feat/dining-session-service`             |
| Jonathan N. Lubo        | Mejora de UI para ingreso de cliente anónimo y acceso desde login                                                                                                         | 06/05/2026                  | 06/05/2026                        | `feat/anonymous-login-ui`                 |
| Leandro E. Guia         | Chat y consultas del cliente y mozo                                                                                                                                       | 26/05/2026                  | 30/05/2026                        | `feat/chat`                               |

Si alguna funcionalidad cambia de responsable o de plazo, este bloque se debe actualizar para que el README siga reflejando el estado real del trabajo del equipo.

## Convencion de estilos

- Usar clases semanticas en los templates de Angular para describir bloques y estructura.
- Mantener utilidades Tailwind inline cuando describen claramente layout, spacing o tipografia, aunque sean varias clases.
- Mover a `scss` del componente solo lo que sea propio de esa pantalla o no sea ergonomico expresar con utilidades, por ejemplo gradientes largos, `env(safe-area-inset-top)`, glows y decoracion.
- Priorizar esta convención especialmente en `shared/ui`, para que los componentes base marquen el estándar del proyecto.
- Como la app apunta a mobile nativo, evitar `sm:`, `md:` y breakpoints mayores salvo necesidad real comprobada.
- Si hace falta usar `@apply`, priorizar una capa global chica en `src/global.scss` para patrones realmente repetidos entre pantallas o componentes.

## Paleta de colores

- Color primario: azul institucional `#006499`
  - Es el color principal de acciones, botones destacados, íconos importantes y acentos visuales.
- Color secundario: celeste claro `#64B5F6`
  - Se usa para acompañar al primario en gradientes, detalles de apoyo y superficies con más luz.
- Color de fondo general: gris azulado claro `#C9D8E4`
  - Es la base visual de la app y ayuda a que las pantallas se sientan llenas sin verse pesadas.
- Color de superficies: gris azulado medio `#BFD0DC`
  - Se usa en tarjetas, bloques y contenedores que deben separarse del fondo.
- Color de superficies elevadas: azul grisáceo muy claro `#DCE8F1`
  - Se reserva para cards principales, formularios o elementos que necesiten más jerarquía.
- Color de texto principal: gris oscuro `#243038`
  - Se usa en títulos y contenido principal para asegurar legibilidad.
- Color de texto secundario: gris medio `#4C5B64`
  - Se usa en descripciones, textos de apoyo y contenido menos protagónico.
- Color de éxito: verde apagado `#4F8A68`
  - Para estados correctos o confirmaciones.
- Color de advertencia: ocre `#C7923C`
  - Para avisos o situaciones que requieren atención.
- Color de error: rojo desaturado `#BF5A67`
  - Para errores, validaciones y acciones destructivas.

### Helpers globales actuales

- `app-text`
- `app-text-muted`
- `app-text-primary`
- `app-safe-top`
- `app-eyebrow`
- `app-link-button`
- `app-link-button--medium`
- `app-link-button--strong`
- `app-actions-end`
- `app-info-panel`

Usarlos solo si el patrón ya se repite entre pantallas o componentes. Si el estilo pertenece claramente a una sola pantalla, mantenerlo inline o en el `scss` local del componente.

## Videos del Proyecto

# Splash Screen

[`docs/videos/splash-screen.mp4`](docs/app-images/splash-screen.mp4)

---

# Login

[`docs/videos/login.mp4`](docs/app-images/login.mp4)

---

# Registro de cliente registrado

![`docs/app-images/registro-cliente-registrado.png`](docs/app-images/registro-cliente-registrado.png)

---

# Registro de cliente anónimo

![`docs/app-images/registro-cliente-anonimo.png`](docs/app-images/registro-cliente-anonimo.png)

---

# Home para cada perfil

## Dueño/Supervisor

![`docs/app-images/home-duenio.png`](docs/app-images/home-duenio.png)

## Metre

![`docs/app-images/home-metre.png`](docs/app-images/home-metre.png)

## Mozo (EN CURSO)

![`docs/app-images/home-mozo.png`](docs/app-images/home-mozo.png)

## Cocinero

![`docs/app-images/home-cocinero.png`](docs/app-images/home-cocinero.png)

## Cantinero

![`docs/app-images/home-cantinero.png`](docs/app-images/home-cantinero.png)

---

# Activar Notificaciones

![`docs/app-images/activar-notificaciones.png`](docs/app-images/activar-notificaciones.png)

---

# Gestionar Clientes

![`docs/app-images/listado-clientes-pendientes.png`](docs/app-images/listado-clientes-pendientes.png)

---

# Gestión de Mesas

![`docs/app-images/gestion-de-mesas.png`](docs/app-images/gestion-de-mesas.png)

---

# Alta de Personal

## Paso 1 - IDENTIDAD

![`docs/app-images/alta-personal-identidad.png`](docs/app-images/alta-personal-identidad.png)

## Paso 2 - ACCESO

![`docs/app-images/alta-personal-acceso.png`](docs/app-images/alta-personal-acceso.png)

---

# Encuestas

## Visualizar Encuestas

![`docs/app-images/visualizar-encuestas.png`](docs/app-images/visualizar-encuestas.png)

## Encuesta - Recomendaciones

![`docs/app-images/encuesta-recomendaciones.png`](docs/app-images/encuesta-recomendaciones.png)

## Encuesta - Destacados

![`docs/app-images/encuesta-destacados.png`](docs/app-images/encuesta-destacados.png)

## Encuesta - Evolucion

![`docs/app-images/encuesta-evolucion.png`](docs/app-images/encuesta-evolucion.png)

---

# Cocinero

## Alta de Plato

![`docs/app-images/cocinero-alta-plato-1.png`](docs/app-images/cocinero-alta-plato-1.png)
![`docs/app-images/cocinero-alta-plato-2.png`](docs/app-images/cocinero-alta-plato-2.png)

## Ver Pedidos

![`docs/app-images/cocinero-pedidos-pendientes.png`](docs/app-images/cocinero-pedidos-pendientes.png)
![`docs/app-images/cocinero-pedidos-en-curso.png`](docs/app-images/cocinero-pedidos-en-curso.png)

---

# Cantinero

## Alta de Bebida

![docs/app-images/cantinero-alta-de-bebida-1.png](docs/app-images/cantinero-alta-de-bebida-1.png)
![docs/app-images/cantinero-alta-de-bebida-2.png](docs/app-images/cantinero-alta-de-bebida-2.png)

## Ver Pedidos

![`docs/app-images/cantinero-pedidos-pendientes.png`](docs/app-images/cantinero-pedidos-pendientes.png)
![`docs/app-images/cantinero-pedidos-en-curso.png`](docs/app-images/cantinero-pedidos-en-curso.png)

---

# Mozo

## Ver/Gestionar Pedidos

![docs/app-images/mozo-pedidos-pendientes.png](docs/app-images/mozo-pedidos-pendientes.png)
![`docs/app-images/mozo-pedidos-en-curso.png`](docs/app-images/mozo-pedidos-en-curso.png)

---

# Metre

## Ver Lista de Espera

![docs/app-images/metre-ver-lista-de-espera.png](docs/app-images/metre-ver-lista-de-espera.png)

## Asignar Mesa

![docs/app-images/metre-asignar-mesa.png](docs/app-images/metre-asignar-mesa.png)

---

# Chat

## Solicitudes de Chat

![docs/app-images/chat-solicitudes.jpg](docs/app-images/chat-solicitudes.jpg)

## Chats cerrados

![docs/app-images/chat-cerrados.jpg](docs/app-images/chat-cerrados.jpg)

## Conversacion activa

![docs/app-images/chat-conversacion-activa.jpg](docs/app-images/chat-conversacion-activa.jpg)

---

# Cliente Registrado/Anónimo

## Bienvenida

![`docs/app-images/cliente-bienvenido.png`](docs/app-images/cliente-bienvenido.png)

## Ingreso al local

![`docs/app-images/cliente-ingreso-al-local.png`](docs/app-images/cliente-ingreso-al-local.png)

## Cantidad de comensales

![docs/app-images/cliente-cantidad-comensales.png](docs/app-images/cliente-cantidad-comensales.png)

## Confirmacion de espera

![docs/app-images/cliente-confirmacion-espera.png](docs/app-images/cliente-confirmacion-espera.png)

## En lista de espera

![docs/app-images/cliente-en-lista-de-espera.png](docs/app-images/cliente-en-lista-de-espera.png)

## Escanear QR de Mesa

![`docs/app-images/cliente-registrado-escanear-qr-mesa.png`](docs/app-images/cliente-registrado-escanear-qr-mesa.png)

## Ver Carta/Hacer Pedido

![`docs/app-images/cliente-hacer-pedido.gif`](docs/app-images/cliente-hacer-pedido.gif)

## Resumen de Pedido

![`docs/app-images/cliente-resumen-de-pedido.png`](docs/app-images/cliente-resumen-de-pedido.png)

## Confirmar envío de pedido

![`docs/app-images/cliente-enviar-pedido.png`](docs/app-images/cliente-enviar-pedido.png)

## En Mesa

![`docs/app-images/cliente-registrado-en-mesa.png`](docs/app-images/cliente-registrado-en-mesa.png)

## Ver Mi Pedido

![`docs/app-images/cliente-registrado-ver-pedido.png`](docs/app-images/cliente-registrado-ver-pedido.png)

## Hacer Encuesta

![`docs/app-images/cliente-registrado-hacer-encuesta.gif`](docs/app-images/cliente-registrado-hacer-encuesta.gif)

## Juegos

![docs/app-images/cliente-juegos.png](docs/app-images/cliente-juegos.png)

## Juego - Mayor o Menor

![docs/app-images/juego-mayor-menor.png](docs/app-images/juego-mayor-menor.png)

## Juego - Piedra, Papel o Tijera

![docs/app-images/juego-piedra-papel-tijera.png](docs/app-images/juego-piedra-papel-tijera.png)

## Juego - Simon Dice

![docs/app-images/juego-simon-dice.png](docs/app-images/juego-simon-dice.png)

## Solicitar cuenta

![docs/app-images/cliente-solicitar-cuenta.png](docs/app-images/cliente-solicitar-cuenta.png)

## Elegir propina

![docs/app-images/cliente-elegir-propina.png](docs/app-images/cliente-elegir-propina.png)

## Confirmar pago

![docs/app-images/cliente-confirmar-pago.png](docs/app-images/cliente-confirmar-pago.png)

## Pago registrado

![docs/app-images/cliente-pago-registrado.png](docs/app-images/cliente-pago-registrado.png)

---

## Códigos QR del proyecto

Los QR de prueba viven en `docs/qr/` para poder verificarlos sin tener que volver a las pantallas de alta. El payload es JSON parseable.

### QR de ingreso al local

Permite a un cliente registrado aprobado o a un cliente anónimo sumarse a la lista de espera del metre.

- Payload: `{"type":"restaurant_entry"}`
- Archivo: [`docs/qr/restaurant-entry.png`](docs/qr/restaurant-entry.png)

![QR de ingreso al local](docs/qr/restaurant-entry.png)

### QR de mesas

Una vez que el metre asigna mesa, el cliente escanea el QR de su mesa para vincularse y acceder al menú. Los archivos siguientes corresponden a las primeras 5 mesas reales registradas.

| Mesa | Tipo     | Capacidad | Payload                        | Archivo                                      |
| ---- | -------- | --------- | ------------------------------ | -------------------------------------------- |
| 1    | Estándar | 4         | `{"type":"table","tableId":1}` | [`docs/qr/mesa_01.png`](docs/qr/mesa_01.png) |
| 2    | VIP      | 6         | `{"type":"table","tableId":2}` | [`docs/qr/mesa_02.png`](docs/qr/mesa_02.png) |
| 3    | MOV_RED  | 4         | `{"type":"table","tableId":3}` | [`docs/qr/mesa_03.png`](docs/qr/mesa_03.png) |
| 4    | Estándar | 8         | `{"type":"table","tableId":4}` | [`docs/qr/mesa_04.png`](docs/qr/mesa_04.png) |
| 5    | VIP      | 10        | `{"type":"table","tableId":5}` | [`docs/qr/mesa_05.png`](docs/qr/mesa_05.png) |

### QR de propinas

Cuando el cliente pide la cuenta (PDF P21), escanea uno de los 5 QR de propina según su satisfacción. El porcentaje se aplica sobre el neto post-descuento.

| Propina | Payload                   | Archivo                                    |
| ------- | ------------------------- | ------------------------------------------ |
| 0 %     | `{"type":"tip","pct":0}`  | [`docs/qr/tip-0.png`](docs/qr/tip-0.png)   |
| 5 %     | `{"type":"tip","pct":5}`  | [`docs/qr/tip-5.png`](docs/qr/tip-5.png)   |
| 10 %    | `{"type":"tip","pct":10}` | [`docs/qr/tip-10.png`](docs/qr/tip-10.png) |
| 15 %    | `{"type":"tip","pct":15}` | [`docs/qr/tip-15.png`](docs/qr/tip-15.png) |
| 20 %    | `{"type":"tip","pct":20}` | [`docs/qr/tip-20.png`](docs/qr/tip-20.png) |

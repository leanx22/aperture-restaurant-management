# aperture-2026

Repositorio para Trabajo Final Integrador

### Integrantes

1. Leon Gabriel Martinez Aquino
2. Guia Leandro Emanuel
3. Lubo Jonathan Nahuel (Líder, dueño del repositorio)

## LOG

- (31/03/26) Jonathan: Creación del repo, inscripción del grupo
- (31/03/26) Leandro: Creación de proyecto nuevo, funciones login básico (sólo le pega al back y retorna si el inicio de sesión es válido o no), página de login provisional.
- (02/04/26) Leandro: RouteGuards para las rutas de login y home. Nueva función getUser() para el authService. Boton de cierre de sesión provisional y párrafo que muestra el email del usuario actual en la página del home.
- (07/04/26) Leandro: Funcionalidad de SplashScreen estática y dinámica.
- (08/04/26) Jonathan: Refactorización de código e implementación front-end del login.
- [MERGE DE LOGIN Y SPLASH]

## Convencion de estilos

- Usar clases semanticas en los templates de Angular para describir bloques y estructura.
- Mantener utilidades Tailwind inline cuando describen claramente layout, spacing o tipografia, aunque sean varias clases.
- Mover a `scss` del componente solo lo que sea propio de esa pantalla o no sea ergonomico expresar con utilidades, por ejemplo gradientes largos, `env(safe-area-inset-top)`, glows y decoracion.
- Priorizar esta convención especialmente en `shared/ui`, para que los componentes base marquen el estándar del proyecto.
- Como la app apunta a mobile nativo, evitar `sm:`, `md:` y breakpoints mayores salvo necesidad real comprobada.
- Si hace falta usar `@apply`, priorizar una capa global chica en `src/global.scss` para patrones realmente repetidos entre pantallas o componentes.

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

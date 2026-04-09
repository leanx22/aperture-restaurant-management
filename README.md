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
- Mover combinaciones largas de utilidades Tailwind a clases semanticas en los archivos `scss` del componente.
- Dejar utilidades inline solo cuando sean pocas, locales y realmente mejoren la lectura.
- Usar CSS normal para layout, responsive y valores complejos, por ejemplo gradientes largos, `env(safe-area-inset-top)` y backgrounds decorativos.
- Priorizar esta convención especialmente en `shared/ui`, para que los componentes base marquen el estándar del proyecto.
- Regla práctica: si un `class="..."` supera 5 utilidades o mezcla varias variantes responsive, se debe evaluar moverlo a `scss`.
- `@apply` no se toma como base de esta convención porque en la configuracion actual de Tailwind 4 + Angular no está resuelto de forma estable dentro de los `scss` de componente.

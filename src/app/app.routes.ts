import { clientValidStatusGuard } from "./guards/client-valid-status-guard";
import { Routes } from "@angular/router";
import { authenticationGuard } from "./guards/authentication-guard";
import { publicGuard } from "./guards/public-guard";
import { notificationGuard } from "./guards/notification-guard";

export const routes: Routes = [
  {
    path: "",
    redirectTo: "fake-splash",
    pathMatch: "full",
  },
  {
    path: "fake-splash",
    loadComponent: () =>
      import("./pages/fake-splash/fake-splash.page").then(
        (m) => m.FakeSplashPage,
      ),
  },
  {
    path: "login",
    loadComponent: () =>
      import("./pages/login/login.page").then((m) => m.LoginPage),
    canActivate: [publicGuard],
  },
  {
    path: "client-register",
    loadComponent: () =>
      import("./features/user-registration/user-registration.page").then(
        (m) => m.UserRegistrationPage,
      ),
  },
  {
    path: "anon-login",
    canActivate: [publicGuard],
    loadComponent: () =>
      import("./pages/anon-login/anon-login.page").then((m) => m.AnonLoginPage),
  },
  {
    // Acceso público a encuestas anteriores (agregadas, sin auth).
    // Cierra deuda fina de P9: el invitado las ve sin poder responder.
    // Reusa las pages de gráficos del admin con backRoute=/encuestas-previas.
    path: 'encuestas-previas',
    children: [
      {
        path: '',
        loadComponent: () => import('./features/public-surveys/public-surveys.page').then(m => m.PublicSurveysPage)
      },
      {
        path: 'recomendaciones',
        data: { backRoute: '/encuestas-previas' },
        loadComponent: () => import('./features/admin-surveys/recomendaciones/recomendaciones.page').then(m => m.AdminSurveysRecomendacionesPage)
      },
      {
        path: 'destacados',
        data: { backRoute: '/encuestas-previas' },
        loadComponent: () => import('./features/admin-surveys/destacados/destacados.page').then(m => m.AdminSurveysDestacadosPage)
      },
      {
        path: 'evolucion',
        data: { backRoute: '/encuestas-previas' },
        loadComponent: () => import('./features/admin-surveys/evolucion/evolucion.page').then(m => m.AdminSurveysEvolucionPage)
      }
    ]
  },
  // --- SECCIÓN ADMINISTRATIVA ---
  {
    path: "admin",
    canActivate: [authenticationGuard],
    data: { roles: ["admin", "supervisor"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/admin/admin.page").then((m) => m.AdminPage),
      },
      {
        path: "alta-empleado",
        loadComponent: () =>
          import("./features/user-registration/user-registration.page").then(
            (m) => m.UserRegistrationPage,
          ),
      },
      {
        path: "aprobar-clientes",
        loadComponent: () =>
          import("./features/pending-customers/pending-customers.page").then(
            (m) => m.PendingCustomersPage,
          ),
      },
      {
        path: "mesas",
        loadComponent: () =>
          import("./features/table-management/table-management.page").then(
            (m) => m.TableManagementPage,
          ),
      },
      {
        path: 'encuestas',
        children: [
          {
            path: '',
            loadComponent: () => import('./features/admin-surveys/admin-surveys.page').then(m => m.AdminSurveysPage)
          },
          {
            path: 'recomendaciones',
            loadComponent: () => import('./features/admin-surveys/recomendaciones/recomendaciones.page').then(m => m.AdminSurveysRecomendacionesPage)
          },
          {
            path: 'destacados',
            loadComponent: () => import('./features/admin-surveys/destacados/destacados.page').then(m => m.AdminSurveysDestacadosPage)
          },
          {
            path: 'evolucion',
            loadComponent: () => import('./features/admin-surveys/evolucion/evolucion.page').then(m => m.AdminSurveysEvolucionPage)
          }
        ]
      }
    ],
  },

  // --- SECCIÓN EMPLEADOS ---
  {
    path: "metre",
    canActivate: [authenticationGuard],
    data: { roles: ["metre"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/metre/metre.page").then((m) => m.MetrePage),
      },
      {
        path: "crear-cliente",
        loadComponent: () =>
          import("./features/user-registration/user-registration.page").then(
            (m) => m.UserRegistrationPage,
          ),
      },
      {
        path: "lista-espera",
        loadComponent: () =>
          import("./features/waitlist-board/waitlist-board.page").then(
            (m) => m.WaitlistBoardPage,
          ),
      },
    ],
  },
  {
    path: "mozo",
    canActivate: [authenticationGuard],
    data: { roles: ["mozo"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/mozo/mozo.page").then((m) => m.MozoPage),
      },
      {
        path: "pedidos",
        loadComponent: () =>
          import("./features/waiter-orders/waiter-orders.page").then(
            (m) => m.WaiterOrdersPage,
          ),
      },
      {
        path: "consultas",
        loadComponent: () =>
          import("./features/waiter-chat/waiter-chat.page").then(
            (m) => m.WaiterChatPage,
          ),
        children: [
          {
            path: "requests",
            loadComponent: () =>
              import(
                "./features/waiter-chat/chat-request/chat-request.page"
              ).then((m) => m.ChatRequestPage),
          },
        ],
      },
    ],
  },
  {
    path: "cocinero",
    canActivate: [authenticationGuard],
    data: { roles: ["cocinero"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/cocinero/cocinero.page").then((m) => m.CocineroPage),
      },
      {
        path: "new-product",
        loadComponent: () =>
          import("./mover/products/new-product/new-product.page").then(
            (m) => m.NewProductPage,
          ),
      },
      {
        path:'pedidos',
        data: { sector: 'kitchen' },
        loadComponent: () => import('./features/sector-orders/sector-orders.page').then(m => m.SectorOrdersPage)
      }
    ],
  },
  {
    path: 'cantinero',
    canActivate: [authenticationGuard],
    data: { roles: ['cantinero'] },
    children:[
      {
        path:'',
        loadComponent: () => import('./pages/cantinero/cantinero.page').then(m => m.CantineroPage)
      },
      {
        path:'new-product',
        loadComponent: () => import ('./mover/products/new-product/new-product.page').then(m => m.NewProductPage)
      },
      {
        path:'pedidos',
        data: { sector: 'bar' },
        loadComponent: () => import('./features/sector-orders/sector-orders.page').then(m => m.SectorOrdersPage)
      }
    ]
  },

  // --- SECCIÓN CLIENTES ---
  {
    path: "cliente",
    canActivate: [clientValidStatusGuard, authenticationGuard],
    data: { roles: ["cliente", "invitado"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/cliente/cliente.page").then((m) => m.ClientePage),
      },
      {
        path: "ingresar",
        loadComponent: () =>
          import("./features/restaurant-entry/restaurant-entry.page").then(
            (m) => m.RestaurantEntryPage,
          ),
      },
      {
        path: "chat",
        loadComponent: () => import("./features/client-chat/client-chat.page").then((m) => m.ClientChatPage,),
      },
      {
        path: 'menu',
        loadComponent: () => import('./features/client-menu/client-menu.page').then(m => m.ClientMenuPage)
      },
      {
        path: 'pedido',
        loadComponent: () => import('./features/client-order/client-order.page').then(m => m.ClientOrderPage)
      },
      {
        path: 'hub',
        loadComponent: () => import('./features/client-hub/client-hub.page').then(m => m.ClientHubPage)
      },
      {
        path: 'juegos',
        // Panel principal con el listado de juegos
        loadComponent: () => import('./features/client-games/client-games.page').then(m => m.ClientGamesPage)
      },
      {
        path: 'juegos/mayor-menor',
        loadComponent: () => import('./features/client-games/games/higher-lower/higher-lower.page').then(m => m.HigherLowerPage)
      },
      {
        path: 'juegos/piedra-papel-tijera',
        loadComponent: () => import('./features/client-games/games/rock-paper-scissors/rock-paper-scissors.page').then(m => m.RockPaperScissorsPage)
      },
      {
        path: 'juegos/simon-dice',
        loadComponent: () => import('./features/client-games/games/simon-says/simon-says.page').then(m => m.SimonSaysPage)
      },
      {
        // P19: stub habilitado para cliente e invitado. P20 ajusta el acceso
        // del invitado a encuestas previas si hace falta.
        path: 'encuesta',
        loadComponent: () => import('./features/client-survey/client-survey.page').then(m => m.ClientSurveyPage)
      },
      {
        // P19: stub habilitado para cliente e invitado. P21 reemplaza con el
        // detalle de mesa, QR de propina y pago simulado.
        path: 'cuenta',
        loadComponent: () => import('./features/client-bill/client-bill.page').then(m => m.ClientBillPage)
      },
    ]
  },
  {
    path: "notification-permission",
    canActivate: [notificationGuard],
    loadComponent: () =>
      import(
        "./pages/notification-permission/notification-permission.page"
      ).then((m) => m.NotificationPermissionPage),
  }
]

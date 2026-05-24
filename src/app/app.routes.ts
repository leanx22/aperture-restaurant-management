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
    ],
  },
  {
    path: "cantinero",
    canActivate: [authenticationGuard],
    data: { roles: ["cantinero"] },
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./pages/cantinero/cantinero.page").then(
            (m) => m.CantineroPage,
          ),
      },
      {
        path: "new-product",
        loadComponent: () =>
          import("./mover/products/new-product/new-product.page").then(
            (m) => m.NewProductPage,
          ),
      },
    ],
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
        path: "menu",
        loadComponent: () =>
          import("./features/client-menu/client-menu.page").then(
            (m) => m.ClientMenuPage,
          ),
      },
      {
        path: "chat",
        loadComponent: () =>
          import("./features/client-chat/client-chat.page").then(
            (m) => m.ClientChatPage,
          ),
      },
    ],
  },
  {
    path: "notification-permission",
    canActivate: [notificationGuard],
    loadComponent: () =>
      import(
        "./pages/notification-permission/notification-permission.page"
      ).then((m) => m.NotificationPermissionPage),
  },
];

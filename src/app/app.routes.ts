import { Routes } from '@angular/router';
import { authenticationGuard } from './guards/authentication-guard';
import { publicGuard } from './guards/public-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'fake-splash',
    pathMatch: 'full',
  },
  {
    path: 'fake-splash',
    loadComponent: () => import('./pages/fake-splash/fake-splash.page').then(m => m.FakeSplashPage)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage),
    canActivate: [publicGuard]
  },
  
  // Dueño y Supervisor (Comparten ruta Admin)
  {
    path: 'admin',
    canActivate: [authenticationGuard],
    children: [
      {
        path: '', // Esta es la ruta /admin (el dashboard principal)
        loadComponent: () => import('./pages/admin/admin.page').then(m => m.AdminPage)
      },
      {
        path: 'alta-empleado', // Esta será la ruta /admin/alta-empleado
        loadComponent: () => import('./components/employee-registration/employee-registration.page').then( m => m.EmployeeRegistrationPage)
      },
      {
        path: 'aprobar-clientes', // /admin/aprobar-clientes
        loadComponent: () => import('./components/pending-customers/pending-customers.page').then( m => m.PendingCustomersPage)
      },
      {
        path: 'mesas', // /admin/mesas
        loadComponent: () => import('./components/table-management/table-management.page').then( m => m.TableManagementPage)
      }
    ]
  },

  // Empleado: Metre (Asignación de mesas)
  {
    path: 'metre',
    loadComponent: () => import('./pages/metre/metre.page').then(m => m.MetrePage),
    canActivate: [authenticationGuard]
  },

  // Empleado: Mozo (Confirmación de pedidos y consultas)
  {
    path: 'mozo',
    loadComponent: () => import('./pages/mozo/mozo.page').then(m => m.MozoPage),
    canActivate: [authenticationGuard]
  },

  // Empleado: Cocinero (Gestión de platos)
  {
    path: 'cocinero',
    loadComponent: () => import('./pages/cocinero/cocinero.page').then(m => m.CocineroPage),
    canActivate: [authenticationGuard]
  },

  // Empleado: Cantinero (Gestión de bebidas)
  {
    path: 'cantinero',
    loadComponent: () => import('./pages/cantinero/cantinero.page').then(m => m.CantineroPage),
    canActivate: [authenticationGuard]
  },

  // Cliente (Registrado y Anónimo)
  {
    path: 'cliente',
    loadComponent: () => import('./pages/cliente/cliente.page').then(m => m.ClientePage),
    canActivate: [authenticationGuard]
  }
];
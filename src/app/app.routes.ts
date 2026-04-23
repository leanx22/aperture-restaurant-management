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
  {
    path: 'client-register',
    loadComponent: () => import('./features/user-registration/user-registration.page').then( m => m.UserRegistrationPage)
  }
  ,
  
  // --- SECCIÓN ADMINISTRATIVA ---
  {
    path: 'admin',
    canActivate: [authenticationGuard],
    data: { roles: ['dueño', 'supervisor'] }, 
    children: [
      {
        path: '', 
        loadComponent: () => import('./pages/admin/admin.page').then(m => m.AdminPage)
      },
      {
        path: 'alta-empleado',
        loadComponent: () => import('./features/user-registration/user-registration.page').then( m => m.UserRegistrationPage)
      },
      {
        path: 'aprobar-clientes',
        loadComponent: () => import('./features/pending-customers/pending-customers.page').then( m => m.PendingCustomersPage)
      },
      {
        path: 'mesas',
        loadComponent: () => import('./features/table-management/table-management.page').then( m => m.TableManagementPage)
      }
    ]
  },

  // --- SECCIÓN EMPLEADOS ---
  {
    path: 'metre',
    canActivate: [authenticationGuard],
    data: { roles: ['metre'] },
      children: [
        {
        path: '', 
        loadComponent: () => import('./pages/metre/metre.page').then(m => m.MetrePage)
        },
        {
        path: 'crear-cliente',
        loadComponent: () => import('./features/user-registration/user-registration.page').then( m => m.UserRegistrationPage)
        }
      ]
  },
  {
    path: 'mozo',
    canActivate: [authenticationGuard],
    data: { roles: ['mozo'] },
    loadComponent: () => import('./pages/mozo/mozo.page').then(m => m.MozoPage)
  },
  {
    path: 'cocinero',
    canActivate: [authenticationGuard],
    data: { roles: ['cocinero'] },
    loadComponent: () => import('./pages/cocinero/cocinero.page').then(m => m.CocineroPage)
  },
  {
    path: 'cantinero',
    canActivate: [authenticationGuard],
    data: { roles: ['cantinero'] },
    loadComponent: () => import('./pages/cantinero/cantinero.page').then(m => m.CantineroPage)
  },

  // --- SECCIÓN CLIENTES ---
  {
    path: 'cliente',
    canActivate: [authenticationGuard],
    data: { roles: ['cliente', 'anonimo'] },
    loadComponent: () => import('./pages/cliente/cliente.page').then(m => m.ClientePage)
  },
];
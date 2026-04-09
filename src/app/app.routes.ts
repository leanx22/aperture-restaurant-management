import { Routes } from '@angular/router';
import { authenticationGuard } from './guards/authentication-guard';
import { publicGuard } from './guards/public-guard';

export const routes: Routes = [
  //Ojo que esto seguro va a dar conflicto al mergear. - Lean
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
    canActivate:[authenticationGuard]
  },
  {
     path: '',
     redirectTo: 'login',
     pathMatch: 'full',
   },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.page').then( m => m.LoginPage),
    canActivate:[publicGuard]
  },
  {
    path: 'fake-splash',
    loadComponent: () => import('./fake-splash/fake-splash.page').then( m => m.FakeSplashPage)
  },
];

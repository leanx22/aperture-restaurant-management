import { Routes } from '@angular/router';
import { authenticationGuard } from './guards/authentication-guard';
import { publicGuard } from './guards/public-guard';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
    canActivate:[authenticationGuard]
  },
  {
     path: '',
     redirectTo: 'fake-splash',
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
  {
    path: 'new-product',
    loadComponent: () => import('./products/new-product/new-product.page').then( m => m.NewProductPage),
    canActivate:[authenticationGuard]
  }
];

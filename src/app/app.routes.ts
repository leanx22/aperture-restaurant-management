import { Routes } from '@angular/router';

export const routes: Routes = [
  //Ojo que esto seguro va a dar conflicto al mergear. - Lean
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: '',
    redirectTo: 'fake-splash',
    pathMatch: 'full',
  },
  {
    path: 'fake-splash',
    loadComponent: () => import('./fake-splash/fake-splash.page').then( m => m.FakeSplashPage)
  },
];

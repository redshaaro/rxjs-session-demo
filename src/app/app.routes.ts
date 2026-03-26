import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'data',
    loadComponent: () =>
      import('./pages/api-posts-demo/api-posts-demo.component').then((m) => m.ApiPostsDemoComponent),
  },
  {
    path: 'form',
    loadComponent: () =>
      import('./pages/simple-form-demo/simple-form-demo.component').then((m) => m.SimpleFormDemoComponent),
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./pages/user-search-demo/user-search-demo.component').then((m) => m.UserSearchDemoComponent),
  },
  { path: '**', redirectTo: '' },
];

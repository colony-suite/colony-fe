import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', title: 'Colony: every tool, one home', loadComponent: () => import('./pages/landing/landing').then(m => m.Landing) },
  {
    path: 'tools', title: 'Tools · Colony',
    data: { eyebrow: 'The tools', showTools: true, copy: 'Each tool gets its own page with what it replaces, its versions and how to install it, as it ships. Cache comes first, then Kit.' },
    loadComponent: () => import('./pages/coming-soon/coming-soon').then(m => m.ComingSoon),
  },
  {
    path: 'docs', title: 'Docs · Colony',
    data: { eyebrow: 'Documentation', copy: 'The guides are being written alongside the code. Install, the CLI for each tool and how the tools fit together will be documented with the first release.' },
    loadComponent: () => import('./pages/coming-soon/coming-soon').then(m => m.ComingSoon),
  },
  { path: 'login', title: 'Log in · Colony', data: { mode: 'login' }, loadComponent: () => import('./pages/auth/auth').then(m => m.Auth) },
  { path: 'signup', title: 'Sign up · Colony', data: { mode: 'signup' }, loadComponent: () => import('./pages/auth/auth').then(m => m.Auth) },
  { path: 'forgot-password', title: 'Forgot password · Colony', data: { mode: 'forgot' }, loadComponent: () => import('./pages/reset/reset').then(m => m.Reset) },
  { path: 'reset-password', title: 'New password · Colony', data: { mode: 'reset' }, loadComponent: () => import('./pages/reset/reset').then(m => m.Reset) },
  { path: 'confirm-email', title: 'Confirm email · Colony', data: { mode: 'confirm' }, loadComponent: () => import('./pages/reset/reset').then(m => m.Reset) },
  {
    path: 'dashboard', canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
    children: [
      { path: '', title: 'Dashboard · Colony', loadComponent: () => import('./pages/dashboard/overview/overview').then(m => m.Overview) },
      { path: 'tools', title: 'Your tools · Colony', loadComponent: () => import('./pages/dashboard/tools/tools').then(m => m.DashboardTools) },
      { path: 'profile', title: 'Profile · Colony', loadComponent: () => import('./pages/dashboard/profile/profile').then(m => m.Profile) },
      { path: 'security', title: 'Security · Colony', loadComponent: () => import('./pages/dashboard/security/security').then(m => m.Security) },
      { path: 'data', title: 'Your data · Colony', loadComponent: () => import('./pages/dashboard/data/data').then(m => m.Data) },
    ],
  },
  { path: '**', redirectTo: '' },
];

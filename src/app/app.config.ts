import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { AuthService, refreshOn401 } from './core/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })),
    // XSRF is on by default and matches the backend's XSRF-TOKEN cookie / X-XSRF-TOKEN header
    provideHttpClient(withInterceptors([refreshOn401])),
    // not awaited: the page renders while the session is restored
    provideAppInitializer(() => { void inject(AuthService).load(); }),
  ],
};

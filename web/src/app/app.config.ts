import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { erroresInterceptor } from './core/errores.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Los parámetros de la URL llegan a las pantallas como input().
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([erroresInterceptor])),
  ],
};

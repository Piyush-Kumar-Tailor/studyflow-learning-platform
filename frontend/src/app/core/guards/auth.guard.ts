
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  console.log('[DEBUG] Auth guard executed');

  if (!authService.isAuthenticated()) {
    console.log('[DEBUG] No authentication token');
    return router.createUrlTree(['/auth/login']);
  }

  if (authService.currentUser()) {
    console.log('[DEBUG] Current user already loaded');
    return true;
  }

  console.log('[DEBUG] Loading current user');

  return authService.loadCurrentUser().pipe(
    map(() => {
      console.log('[DEBUG] Current user loaded successfully');
      return true;
    }),
    catchError(error => {
      console.error('[DEBUG] Current user loading failed:', error);
      return of(router.createUrlTree(['/auth/login']));
    })
  );
};
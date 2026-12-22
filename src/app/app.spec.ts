import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { passwordChecks } from './core/password-rules';
import { routes } from './app.routes';
import { ThemeService } from './core/theme.service';
import { AuthService, errorMessage, refreshOn401 } from './core/auth.service';
import { authGuard } from './core/auth.guard';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

describe('App', () => {
  it('creates the app and applies a theme class to <html>', () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect(['light', 'dark']).toContain(document.documentElement.className);
  });
});

describe('ThemeService', () => {
  it('remembers the toggled theme', () => {
    localStorage.clear();
    const t = TestBed.inject(ThemeService);
    const before = t.theme();
    t.toggle();
    expect(t.theme()).not.toBe(before);
    expect(localStorage.getItem('colony-theme')).toBe(t.theme());
  });
});

describe('passwordChecks', () => {
  it('checks each rule', () => {
    expect(passwordChecks('')).toEqual([false, false, false, false, false]);
    expect(passwordChecks('Abcdef1!')).toEqual([true, true, true, true, true]);
    expect(passwordChecks('abcdefgh')).toEqual([true, true, false, false, false]);
  });
});

describe('AuthService', () => {
  const user = { id: '1', name: 'Ada', email: 'ada@example.com' };
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([refreshOn401])), provideHttpClientTesting()],
    });
    return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  };

  it('logs in and keeps the user', async () => {
    const { auth, http } = setup();
    const done = auth.login({ email: user.email, password: 'Abcdef1!', keepLoggedIn: true });
    const req = http.expectOne('/api/auth/login');
    expect(req.request.body.keepLoggedIn).toBe(true);
    req.flush(user);
    await done;
    expect(auth.user()).toEqual(user);
  });

  it('refreshes once on a 401 and retries', async () => {
    const { auth, http } = setup();
    const done = auth.load();
    http.expectOne('/api/auth/me').flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/auth/me').flush(user);
    await done;
    expect(auth.user()).toEqual(user);
    http.verify();
  });

  it('stays logged out when refresh fails', async () => {
    const { auth, http } = setup();
    const done = auth.load();
    http.expectOne('/api/auth/me').flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await done;
    expect(auth.user()).toBeNull();
    http.verify();
  });

  it('does not refresh on a wrong password', async () => {
    const { auth, http } = setup();
    const done = auth.login({ email: user.email, password: 'x', keepLoggedIn: false });
    http.expectOne('/api/auth/login').flush({ error: 'invalid_credentials' }, { status: 401, statusText: 'Unauthorized' });
    await expect(done).rejects.toBeInstanceOf(HttpErrorResponse);
    http.verify();
  });
});

describe('authGuard', () => {
  const run = async (me: { body: object; status: number }) => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(withInterceptors([refreshOn401])), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    expect(auth.load()).toBe(auth.load()); // the session is restored once
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as Promise<boolean | UrlTree>;
    http.expectOne('/api/auth/me').flush(me.body, { status: me.status, statusText: '' });
    if (me.status === 401) http.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: '' });
    return { value: await result, router: TestBed.inject(Router) };
  };

  it('lets a logged-in user in', async () => {
    expect((await run({ body: { id: '1', name: 'Ada', email: 'a@b.c' }, status: 200 })).value).toBe(true);
  });

  it('sends a logged-out visitor to /login', async () => {
    const { value, router } = await run({ body: { error: 'unauthorized' }, status: 401 });
    expect(router.serializeUrl(value as UrlTree)).toBe('/login');
  });
});

describe('errorMessage', () => {
  const res = (status: number, error: unknown) => new HttpErrorResponse({ status, error });
  it('maps backend errors', () => {
    expect(errorMessage(res(400, { error: 'validation_failed', fields: { email: 'bad' } }))).toEqual({ fields: { email: 'bad' } });
    expect(errorMessage(res(401, { error: 'invalid_credentials' })).form).toBe('Wrong email or password.');
    expect(errorMessage(res(0, null)).form).toContain("Can't reach Colony");
  });
});

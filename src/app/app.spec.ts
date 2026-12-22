import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { Dialog } from './components/dialog/dialog';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { passwordChecks } from './core/password-rules';
import { routes } from './app.routes';
import { ThemeService } from './core/theme.service';
import { AuthService, errorMessage, refreshOn401 } from './core/auth.service';
import { authGuard } from './core/auth.guard';
import { AccountService, day, deviceName, when } from './core/account.service';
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
    http.expectOne('/api/account/me').flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/account/me').flush(user);
    await done;
    expect(auth.user()).toEqual(user);
    http.verify();
  });

  it('stays logged out when refresh fails', async () => {
    const { auth, http } = setup();
    const done = auth.load();
    http.expectOne('/api/account/me').flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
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
    http.expectOne('/api/account/me').flush(me.body, { status: me.status, statusText: '' });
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

describe('AccountService', () => {
  const user = { id: '1', name: 'Ada', email: 'ada@example.com' };
  const setup = () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([refreshOn401])), provideHttpClientTesting()] });
    return { account: TestBed.inject(AccountService), auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  };

  it('saves the name and updates the user', async () => {
    const { account, auth, http } = setup();
    const done = account.updateName('Grace');
    const req = http.expectOne('/api/account/me');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ name: 'Grace' });
    req.flush({ ...user, name: 'Grace' });
    await done;
    expect(auth.user()?.name).toBe('Grace');
  });

  it('changes the password', async () => {
    const { account, http } = setup();
    const done = account.changePassword('Old1!aaa', 'New1!aaa');
    const req = http.expectOne('/api/account/password');
    expect(req.request.body).toEqual({ currentPassword: 'Old1!aaa', newPassword: 'New1!aaa' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await done;
  });

  it('reports a wrong current password', () => {
    const err = new HttpErrorResponse({ status: 400, error: { error: 'invalid_password' } });
    expect(errorMessage(err).form).toBe('That password is wrong.');
  });

  it('deletes the account with the password and drops the user', async () => {
    const { account, auth, http } = setup();
    auth.user.set(user);
    const done = account.deleteAccount('pw');
    const req = http.expectOne('/api/account');
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toEqual({ password: 'pw' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await done;
    expect(auth.user()).toBeNull();
  });

  it('ends one session or all the others', async () => {
    const { account, http } = setup();
    const one = account.endSession('s1');
    const r1 = http.expectOne('/api/account/sessions/s1');
    expect(r1.request.method).toBe('DELETE');
    r1.flush(null);
    const rest = account.endOtherSessions();
    const r2 = http.expectOne('/api/account/sessions/revoke-others');
    expect(r2.request.method).toBe('POST');
    r2.flush(null);
    await Promise.all([one, rest]);
  });
});

describe('deviceName and when', () => {
  it('names devices from the user agent', () => {
    expect(deviceName('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36')).toBe('Chrome on Linux');
    expect(deviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox on Windows');
    expect(deviceName('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36')).toBe('Chrome on Android');
    expect(deviceName(null)).toBe('Unknown device');
  });

  it('shows the time for today and the date otherwise', () => {
    const now = new Date(2026, 11, 22, 18, 0);
    expect(when(new Date(2026, 11, 22, 9, 42).toISOString(), now)).toBe('Today, 09:42');
    expect(when(new Date(2026, 11, 19, 12, 0).toISOString(), now)).toBe('19 Dec 2026');
    expect(day(new Date(2026, 11, 22, 9, 42).toISOString(), now)).toBe('today');
  });
});

describe('Dialog', () => {
  @Component({
    imports: [Dialog],
    template: `<app-dialog title="T"><form (submit)="$event.preventDefault(); sent = true"><button type="submit">Go</button></form></app-dialog>`,
  })
  class Host { sent = false; }

  it('lets a form inside it submit', () => {
    // jsdom has no showModal; the dialog only needs it to exist
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    expect(fixture.componentInstance.sent).toBe(true);
  });
});

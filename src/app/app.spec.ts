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
import { RouterTestingHarness } from '@angular/router/testing';
import { SOCIAL_ERRORS, socialUrl } from './pages/auth/auth';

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
  const user = { id: '1', name: 'Ada', email: 'ada@example.com', hasPassword: true, avatarUrl: null };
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

  it('asks for a reset link', async () => {
    const { auth, http } = setup();
    const done = auth.forgotPassword(user.email);
    const req = http.expectOne('/api/auth/forgot-password');
    expect(req.request.body).toEqual({ email: user.email });
    req.flush(null, { status: 202, statusText: 'Accepted' });
    await done;
  });

  it('resets the password and drops the user, whose sessions are now revoked', async () => {
    const { auth, http } = setup();
    auth.user.set(user);
    const done = auth.resetPassword('tok', 'Abcdef1!');
    const req = http.expectOne('/api/auth/reset-password');
    expect(req.request.body).toEqual({ token: 'tok', newPassword: 'Abcdef1!' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await done;
    expect(auth.user()).toBeNull();
  });

  it('asks for an email change, with the password only when there is one', async () => {
    const { auth, http } = setup();
    for (const [pw, body] of [['pw', { newEmail: 'new@example.com', password: 'pw' }], [undefined, { newEmail: 'new@example.com' }]] as const) {
      const done = auth.changeEmail('new@example.com', pw);
      const req = http.expectOne('/api/account/email');
      expect(req.request.body).toEqual(body);
      req.flush(null, { status: 202, statusText: 'Accepted' });
      await done;
    }
  });

  it('confirms the email without refreshing on a 401', async () => {
    const { auth, http } = setup();
    const done = auth.confirmEmail('tok');
    const req = http.expectOne('/api/account/email/confirm');
    expect(req.request.body).toEqual({ token: 'tok' });
    req.flush({ error: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await expect(done).rejects.toBeInstanceOf(HttpErrorResponse);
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
    expect(errorMessage(res(400, { error: 'same_email' })).form).toBe('That’s already your email.');
    expect(errorMessage(res(400, { error: 'invalid_token' })).form).toContain('expired or was already used');
  });
});

describe('Reset page', () => {
  const open = async (url: string) => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(withInterceptors([refreshOn401])), provideHttpClientTesting()],
    });
    const harness = await RouterTestingHarness.create(url);
    const http = TestBed.inject(HttpTestingController);
    const text = () => (harness.routeNativeElement as HTMLElement).textContent ?? '';
    const settle = async () => { await new Promise(r => setTimeout(r)); harness.detectChanges(); };
    return { harness, http, text, settle, router: TestBed.inject(Router) };
  };
  const fill = (el: HTMLElement, sel: string, v: string) => {
    const i = el.querySelector<HTMLInputElement>(sel)!;
    i.value = v;
    i.dispatchEvent(new Event('input'));
  };
  const submit = (el: HTMLElement) => el.querySelector('form')!.dispatchEvent(new Event('submit'));

  it('rejects a bad email without calling the backend', async () => {
    const { harness, http, text } = await open('/forgot-password');
    const el = harness.routeNativeElement as HTMLElement;
    fill(el, '#f-email', 'you.example.com');
    submit(el);
    harness.detectChanges();
    expect(text()).toContain('Enter a valid email');
    http.verify();
  });

  it('shows the sent step, and the limit on 429', async () => {
    const { harness, http, text, settle } = await open('/forgot-password');
    const el = harness.routeNativeElement as HTMLElement;
    fill(el, '#f-email', 'ada@example.com');
    submit(el);
    http.expectOne('/api/auth/forgot-password').flush({ error: 'too_many_attempts' }, { status: 429, statusText: '' });
    await settle();
    expect(text()).toContain('Too many attempts');
    submit(el);
    http.expectOne('/api/auth/forgot-password').flush(null, { status: 202, statusText: '' });
    await settle();
    expect(text()).toContain('Check your inbox.');
    expect(text()).toContain('ada@example.com');
  });

  it('takes the token out of the address bar and saves the new password', async () => {
    const { harness, http, text, settle, router } = await open('/reset-password?token=secret');
    await settle();
    expect(router.url).toBe('/reset-password');
    const el = harness.routeNativeElement as HTMLElement;
    fill(el, '#f-pw', 'Abcdef1!');
    fill(el, '#f-pw2', 'Abcdef1');
    submit(el);
    harness.detectChanges();
    expect(text()).toContain('Tick off every rule');
    http.verify();
    fill(el, '#f-pw2', 'Abcdef1!');
    submit(el);
    const req = http.expectOne('/api/auth/reset-password');
    expect(req.request.body).toEqual({ token: 'secret', newPassword: 'Abcdef1!' });
    req.flush(null, { status: 204, statusText: '' });
    await settle();
    expect(text()).toContain('All calm again.');
  });

  it('shows the expired step for a used link, and without a token', async () => {
    const used = await open('/reset-password?token=old');
    const el = used.harness.routeNativeElement as HTMLElement;
    fill(el, '#f-pw', 'Abcdef1!');
    fill(el, '#f-pw2', 'Abcdef1!');
    submit(el);
    used.http.expectOne('/api/auth/reset-password').flush({ error: 'invalid_reset_token' }, { status: 400, statusText: '' });
    await used.settle();
    expect(used.text()).toContain('That link has run out.');

    TestBed.resetTestingModule();
    const none = await open('/reset-password');
    expect(none.text()).toContain('That link has run out.');
  });
});

describe('Confirm email page', () => {
  const user = { id: '1', name: 'Ada', email: 'new@example.com', hasPassword: true, avatarUrl: null };
  const open = async (url: string) => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(withInterceptors([refreshOn401])), provideHttpClientTesting()],
    });
    const harness = await RouterTestingHarness.create(url);
    const http = TestBed.inject(HttpTestingController);
    const text = () => (harness.routeNativeElement as HTMLElement).textContent ?? '';
    const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r)); harness.detectChanges(); };
    return { harness, http, text, settle, router: TestBed.inject(Router) };
  };
  const unauthorized = { status: 401, statusText: 'Unauthorized' };

  it('takes the token out of the address bar, confirms it and shows the new email', async () => {
    const { http, text, settle, router } = await open('/confirm-email?token=secret');
    await settle();
    expect(router.url).toBe('/confirm-email');
    http.expectOne('/api/account/me').flush({ ...user, email: 'old@example.com' });
    await settle();
    const req = http.expectOne('/api/account/email/confirm');
    expect(req.request.body).toEqual({ token: 'secret' });
    req.flush(null, { status: 204, statusText: '' });
    await settle();
    http.expectOne('/api/account/me').flush(user);
    await settle();
    expect(text()).toContain('Your email is now new@example.com');
    http.verify();
  });

  it('asks a signed-out visitor to log in with the new address', async () => {
    const { http, text, settle } = await open('/confirm-email?token=secret');
    await settle();
    http.expectOne('/api/account/me').flush({ error: 'unauthorized' }, unauthorized);
    http.expectOne('/api/auth/refresh').flush({ error: 'unauthorized' }, unauthorized);
    await settle();
    http.expectOne('/api/account/email/confirm').flush(null, { status: 204, statusText: '' });
    await settle();
    http.expectOne('/api/account/me').flush({ error: 'unauthorized' }, unauthorized);
    http.expectOne('/api/auth/refresh').flush({ error: 'unauthorized' }, unauthorized);
    await settle();
    expect(text()).toContain('Log in with your new address');
  });

  for (const [status, error, shown] of [[400, 'invalid_token', 'That link has run out.'], [409, 'email_taken', 'That email is taken.']] as const) {
    it(`shows "${shown}" on ${error}`, async () => {
      const { http, text, settle } = await open('/confirm-email?token=old');
      await settle();
      http.expectOne('/api/account/me').flush(user);
      await settle();
      http.expectOne('/api/account/email/confirm').flush({ error }, { status, statusText: '' });
      await settle();
      expect(text()).toContain(shown);
    });
  }

  it('shows the expired step without a token', async () => {
    const { http, text } = await open('/confirm-email');
    expect(text()).toContain('That link has run out.');
    expect(text()).toContain('Change-email links');
    http.verify();
  });
});

describe('Social sign-in', () => {
  it('builds the start URL, passing continue on', () => {
    expect(socialUrl('google', null)).toBe('/oauth2/authorization/google');
    expect(socialUrl('github', '/oauth2/authorize?a=1&b=2')).toBe('/oauth2/authorization/github?continue=%2Foauth2%2Fauthorize%3Fa%3D1%26b%3D2');
  });

  const open = async (url: string) => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    const harness = await RouterTestingHarness.create(url);
    await new Promise(r => setTimeout(r));
    harness.detectChanges();
    return { text: (harness.routeNativeElement as HTMLElement).textContent ?? '', url: TestBed.inject(Router).url };
  };

  for (const [code, msg] of [
    ['access_denied', SOCIAL_ERRORS['access_denied']],
    ['email_unverified', SOCIAL_ERRORS['email_unverified']],
    ['oauth_failed', SOCIAL_ERRORS['oauth_failed']],
    ['<b>whatever</b>', SOCIAL_ERRORS['oauth_failed']],
  ]) {
    it(`shows the message for error=${code} and drops only error from the URL`, async () => {
      const { text, url } = await open(`/login?error=${encodeURIComponent(code)}&continue=%2Fdashboard`);
      expect(text).toContain(msg);
      expect(text).not.toContain('whatever');
      expect(url).toBe('/login?continue=%2Fdashboard');
    });
  }
});

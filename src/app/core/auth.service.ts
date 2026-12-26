import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, shareReplay, switchMap, throwError } from 'rxjs';

/**
 * The shared Colony account (colony-be). Calls go to relative `/api` URLs: same origin, so the session
 * cookies and Angular's built-in XSRF header (`XSRF-TOKEN` → `X-XSRF-TOKEN`) just work. In dev,
 * `proxy.conf.json` forwards `/api` to the backend.
 */
const API = '/api/auth';

/** `hasPassword` is false for a Google/GitHub-only account. `avatarUrl` is an uploaded or Google/GitHub photo, or null. */
export interface User { id: string; name: string; email: string; hasPassword: boolean; avatarUrl: string | null; }
export interface LoginBody { email: string; password: string; keepLoggedIn: boolean; }
export interface SignupBody { name: string; email: string; password: string; acceptedTerms: boolean; }
export interface FormErrors { form?: string; fields: Record<string, string>; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  /** The logged-in user, or null. */
  readonly user = signal<User | null>(null);
  /** First letter of the name, for avatars. */
  readonly initial = computed(() => (this.user()?.name.trim()[0] ?? '?').toUpperCase());

  private loading?: Promise<void>;

  /**
   * Restores the session once, on startup; later calls (the dashboard guard) wait for that same restore.
   * Never throws: logged out or backend down both mean "no user".
   */
  load(): Promise<void> {
    return this.loading ??= firstValueFrom(this.http.get<User>('/api/account/me')).then(u => this.user.set(u), () => this.user.set(null));
  }

  /** Fetches the user again, past the cached startup restore. */
  reload(): Promise<void> {
    this.loading = undefined;
    return this.load();
  }

  async login(body: LoginBody): Promise<void> {
    this.user.set(await firstValueFrom(this.http.post<User>(`${API}/login`, body)));
  }

  /** Signup doesn't set the session cookies, so log straight in after it. */
  async signup(body: SignupBody): Promise<void> {
    await firstValueFrom(this.http.post<User>(`${API}/signup`, body));
    await this.login({ email: body.email, password: body.password, keepLoggedIn: false });
  }

  /** Always 202, whether or not the account exists. */
  async forgotPassword(email: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API}/forgot-password`, { email }));
  }

  /** A reset ends every session, this one included. */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API}/reset-password`, { token, newPassword }));
    this.user.set(null);
  }

  async updateName(name: string): Promise<void> {
    this.user.set(await firstValueFrom(this.http.patch<User>('/api/account/me', { name })));
  }

  /** Mails a link to the new address; the email changes only when it is opened. A Google/GitHub-only user sends no password. */
  async changeEmail(newEmail: string, password?: string): Promise<void> {
    await firstValueFrom(this.http.post('/api/account/email', password === undefined ? { newEmail } : { newEmail, password }));
  }

  /** Works signed out. Every other session is signed out, and this one too unless its access cookie was sent. */
  async confirmEmail(token: string): Promise<void> {
    await firstValueFrom(this.http.post('/api/account/email/confirm', { token }));
  }

  /** JPEG, PNG or WebP up to 2 MB; replaces any earlier photo. */
  async uploadAvatar(file: Blob): Promise<void> {
    const form = new FormData();
    form.append('file', file);
    this.user.set(await firstValueFrom(this.http.put<User>('/api/account/avatar', form)));
  }

  /** Clears the photo, an uploaded one or a Google/GitHub one. */
  async removeAvatar(): Promise<void> {
    await firstValueFrom(this.http.delete('/api/account/avatar'));
    this.user.update(u => u && { ...u, avatarUrl: null });
  }

  /**
   * Confirmed by the password, or by the account email when there is no password. The backend clears the cookies;
   * a wrong confirmation is a 400 `invalid_password`.
   */
  async deleteAccount(confirm: { password: string } | { email: string }): Promise<void> {
    await firstValueFrom(this.http.delete('/api/account', { body: confirm }));
    this.user.set(null);
  }

  async logout(): Promise<void> {
    try { await firstValueFrom(this.http.post(`${API}/logout`, null)); } finally { this.user.set(null); }
  }
}

/** These answer 401 on purpose (wrong password, dead refresh token): never refresh-and-retry them. */
const NO_RETRY = [...['login', 'signup', 'refresh', 'logout', 'forgot-password', 'reset-password'].map(p => `${API}/${p}`), '/api/account/email/confirm'];
/** One refresh in flight, shared by every request that hit a 401 at the same time. */
let refreshing: Observable<unknown> | null = null;

/** The access cookie lives 15 minutes: on a 401, swap the refresh cookie for new ones once, then retry. */
export const refreshOn401: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/') || NO_RETRY.includes(req.url)) return next(req);
  const http = inject(HttpClient);
  return next(req).pipe(catchError(e => {
    if (!(e instanceof HttpErrorResponse) || e.status !== 401) return throwError(() => e);
    refreshing ??= http.post(`${API}/refresh`, null).pipe(finalize(() => (refreshing = null)), shareReplay(1));
    // a failed refresh passes the original 401 on
    return refreshing.pipe(catchError(() => throwError(() => e)), switchMap(() => next(req)));
  }));
};

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Wrong email or password.',
  email_taken: 'That email already has an account.',
  invalid_password: 'That password isn’t right.',
  unsupported_image_type: 'That file isn’t a PNG, JPG or WebP. Try another one.',
  payload_too_large: 'That photo is over 2 MB. Try a smaller one.',
  last_sign_in_method: 'It’s your only way to sign in. Set a password first.',
  too_many_attempts: 'Too many attempts. Try again in a few minutes.',
  same_email: 'That’s already your email.',
  invalid_token: 'This link has expired or was already used. Ask for a new one from your profile.',
  reauth_required: 'For your security, sign in again first.',
};

/** Turns the backend's `{error, fields}` body into what the form shows. */
export function errorMessage(err: unknown): FormErrors {
  if (!(err instanceof HttpErrorResponse)) return { form: 'Something went wrong. Please try again.', fields: {} };
  if (err.status === 0 || err.status >= 500) return { form: "Can't reach Colony right now. Please try again.", fields: {} };
  const body = err.error as { error?: string; fields?: Record<string, string> } | null;
  if (body?.error === 'validation_failed' && body.fields) return { fields: body.fields };
  return { form: MESSAGES[body?.error ?? ''] ?? 'Something went wrong. Please try again.', fields: {} };
}

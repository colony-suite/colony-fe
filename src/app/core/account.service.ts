import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService, User } from './auth.service';

/** Account dashboard calls to colony-be (`/api/account/*`, `/api/tools`). Same origin, like AuthService. */
const API = '/api/account';

export interface Session { id: string; userAgent: string | null; createdAt: string; lastUsedAt: string; current: boolean; }
export interface ToolSignIn { id: string; name: string; url: string; firstSignedInAt: string; lastSignedInAt: string; }
export interface CatalogueTool { id: string; name: string; description: string; url: string; status: 'available' | 'coming_soon'; }

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  async updateName(name: string): Promise<void> {
    this.auth.user.set(await firstValueFrom(this.http.patch<User>(`${API}/me`, { name })));
  }

  /** Signs out every other session on the backend. */
  changePassword(currentPassword: string, newPassword: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${API}/password`, { currentPassword, newPassword }));
  }

  sessions(): Promise<Session[]> { return firstValueFrom(this.http.get<Session[]>(`${API}/sessions`)); }
  endSession(id: string): Promise<unknown> { return firstValueFrom(this.http.delete(`${API}/sessions/${id}`)); }
  endOtherSessions(): Promise<unknown> { return firstValueFrom(this.http.post(`${API}/sessions/revoke-others`, null)); }

  /** Tools this account has signed in to, most recent first. */
  toolSignIns(): Promise<ToolSignIn[]> { return firstValueFrom(this.http.get<ToolSignIn[]>(`${API}/tools`)); }
  /** The public tool catalogue, with each tool's status and URL. */
  catalogue(): Promise<CatalogueTool[]> { return firstValueFrom(this.http.get<CatalogueTool[]>('/api/tools')); }

  /** Fetched through HttpClient (not a plain link) so an expired access cookie is refreshed first. */
  async exportData(): Promise<void> {
    const blob = await firstValueFrom(this.http.get(`${API}/export`, { responseType: 'blob' }));
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'colony-account.json' });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  /** The backend clears the cookies; drop the user locally too. */
  async deleteAccount(password: string): Promise<void> {
    await firstValueFrom(this.http.delete(API, { body: { password } }));
    this.auth.user.set(null);
  }
}

/** "Firefox on Windows" from a user agent; good enough for a sessions list. */
export function deviceName(ua: string | null): string {
  if (!ua) return 'Unknown device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'A browser';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} on ${os}` : browser;
}

export const isPhone = (ua: string | null): boolean => /Android|iPhone|iPad|Mobile/.test(ua ?? '');

/** "Today, 09:42" for today, otherwise "19 Dec 2026". */
export function when(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (d.toDateString() === now.toDateString()) {
    return 'Today, ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "today" or "19 Dec 2026", for the middle of a sentence. */
export const day = (iso: string, now = new Date()): string => (when(iso, now).startsWith('Today') ? 'today' : when(iso, now));

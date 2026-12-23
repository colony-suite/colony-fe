import { httpResource } from '@angular/common/http';

/** One sign-in (`GET /api/account/sessions`), most recently used first. */
export interface Session { id: string; userAgent: string | null; createdAt: string; lastUsedAt: string; current: boolean; }

/** Call from a field initializer: it needs an injection context. */
export const sessions = () => httpResource<Session[]>(() => '/api/account/sessions', { defaultValue: [] });

/** "Chrome on Linux" from a user agent. Order matters: Edge and Opera say Chrome, Chrome says Safari. */
const BROWSERS: [RegExp, string][] = [[/Edg\//, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/Firefox\/|FxiOS/, 'Firefox'], [/Chrome\/|CriOS/, 'Chrome'], [/Safari\//, 'Safari']];
const SYSTEMS: [RegExp, string][] = [[/Android/, 'Android'], [/iPhone|iPad|iPod/, 'iOS'], [/Windows/, 'Windows'], [/Mac OS X|Macintosh/, 'macOS'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']];

export function device(ua: string | null): { label: string; phone: boolean } {
  const s = ua ?? '';
  const browser = BROWSERS.find(([r]) => r.test(s))?.[1] ?? 'Unknown browser';
  const os = SYSTEMS.find(([r]) => r.test(s))?.[1];
  return { label: os ? `${browser} on ${os}` : browser, phone: /Mobi|Android|iPhone|iPod/.test(s) };
}

import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PASSWORD_RULES, passwordChecks } from '../../core/password-rules';
import { ThemeService } from '../../core/theme.service';
import { AuthService, FormErrors, errorMessage } from '../../core/auth.service';
import { Icon } from '../../components/icon/icon';
import { LogoMark } from '../../components/logo-mark/logo-mark';
import { PondScene } from '../../components/pond-scene/pond-scene';

/** Where the backend starts a Google/GitHub sign-in; `continue` is passed on as-is. */
export function socialUrl(provider: 'google' | 'github', next: string | null): string {
  return `/oauth2/authorization/${provider}` + (next ? `?continue=${encodeURIComponent(next)}` : '');
}

/** Codes the backend puts in `/login?error=`; anything else gets the generic one. */
export const SOCIAL_ERRORS: Record<string, string> = {
  access_denied: 'Sign-in was cancelled.',
  email_unverified: 'Your Google/GitHub account has no verified email. Verify one with the provider (for GitHub: a verified primary email), then try again.',
  oauth_failed: "We couldn't sign you in. Please try again.",
};

/** Log in and Sign up share one Pond scene; the route (`data.mode`) picks the form. */
@Component({
  selector: 'app-auth',
  imports: [RouterLink, Icon, LogoMark, PondScene],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
  // Back from the provider can restore this page from the bfcache with the buttons still busy.
  host: { '(window:pageshow)': 'busy.set(false)' },
})
export class Auth {
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  protected readonly isLogin = this.route.snapshot.data['mode'] === 'login';
  protected readonly showPw = signal(false);
  protected readonly pw = signal('');
  protected readonly rules = PASSWORD_RULES;
  protected readonly checks = computed(() => passwordChecks(this.pw()));
  /** The checklist only appears while the user is typing a password. */
  protected readonly showRules = computed(() => this.pw().length > 0);
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  constructor() {
    const code = this.route.snapshot.queryParamMap.get('error');
    if (code) {
      this.errors.set({ form: SOCIAL_ERRORS[code] ?? SOCIAL_ERRORS['oauth_failed'], fields: {} });
      void this.router.navigate([], { queryParams: { error: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  /** A full page navigation: the backend runs the whole provider round trip and sets the cookies. */
  protected social(provider: 'google' | 'github'): void {
    if (this.busy()) return;
    this.busy.set(true);
    location.assign(socialUrl(provider, this.route.snapshot.queryParamMap.get('continue')));
  }

  protected go(mode: 'login' | 'signup'): void { void this.router.navigateByUrl('/' + mode); }

  /** `aria-describedby` for an input: its own error (`<field>-err`) plus any extra id. */
  protected describedBy(field: string, extra: string | null = null): string | null {
    return [extra, this.errors().fields[field] ? field + '-err' : null].filter(Boolean).join(' ') || null;
  }

  protected async submit(e: Event): Promise<void> {
    e.preventDefault();
    if (this.busy()) return;
    const f = new FormData(e.target as HTMLFormElement);
    const email = String(f.get('email') ?? '');
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      if (this.isLogin) await this.auth.login({ email, password: this.pw(), keepLoggedIn: f.has('keepLoggedIn') });
      else await this.auth.signup({ name: String(f.get('name') ?? ''), email, password: this.pw(), acceptedTerms: f.has('acceptedTerms') });
      await this.router.navigateByUrl('/dashboard');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}

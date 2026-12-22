import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PASSWORD_RULES, passwordChecks } from '../../core/password-rules';
import { ThemeService } from '../../core/theme.service';
import { AuthService, FormErrors, errorMessage } from '../../core/auth.service';
import { Icon } from '../../components/icon/icon';
import { LogoMark } from '../../components/logo-mark/logo-mark';

/** Log in and Sign up share one Pond scene; the route (`data.mode`) picks the form. */
@Component({
  selector: 'app-auth',
  imports: [RouterLink, Icon, LogoMark],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class Auth {
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly isLogin = inject(ActivatedRoute).snapshot.data['mode'] === 'login';
  protected readonly showPw = signal(false);
  protected readonly pw = signal('');
  protected readonly rules = PASSWORD_RULES;
  protected readonly checks = computed(() => passwordChecks(this.pw()));
  /** The checklist only appears while the user is typing a password. */
  protected readonly showRules = computed(() => this.pw().length > 0);
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });
  protected readonly wave1 = 'M0,800 q20,-10 40,0' + ' t40,0'.repeat(35);
  protected readonly wave2 = 'M60,850 q20,-10 40,0' + ' t40,0'.repeat(35);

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

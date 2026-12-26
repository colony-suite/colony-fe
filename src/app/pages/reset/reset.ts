import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PASSWORD_RULES, passwordChecks } from '../../core/password-rules';
import { ThemeService } from '../../core/theme.service';
import { AuthService, errorMessage } from '../../core/auth.service';
import { Icon } from '../../components/icon/icon';
import { LogoMark } from '../../components/logo-mark/logo-mark';
import { PondScene } from '../../components/pond-scene/pond-scene';

type Step = 'request' | 'sent' | 'reset' | 'done' | 'expired';
const EMAIL = /^[^@\s]+@[^@\s]+$/;

/** Forgot password (`/forgot-password`) and the emailed link (`/reset-password?token=`), Open water design. */
@Component({
  selector: 'app-reset',
  imports: [RouterLink, Icon, LogoMark, PondScene],
  templateUrl: './reset.html',
  styleUrls: ['../auth/auth.css', './reset.css'],
})
export class Reset {
  protected readonly theme = inject(ThemeService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);
  /** Kept only here: never logged, never stored, gone from the address bar. */
  private readonly token: string | null;

  protected readonly step = signal<Step>('request');
  protected readonly busy = signal(false);
  protected readonly formErr = signal<string | null>(null);

  protected readonly email = signal('');
  protected readonly emailBad = signal(false);
  protected readonly limited = signal(false);
  protected readonly resent = signal(false);

  protected readonly pw1 = signal('');
  protected readonly pw2 = signal('');
  protected readonly showPw = signal(false);
  protected readonly pwTried = signal(false);
  protected readonly pwFieldErr = signal<string | null>(null);
  protected readonly rules = [...PASSWORD_RULES, 'Passwords match'];
  protected readonly checks = computed(() => [...passwordChecks(this.pw1()), this.pw1().length > 0 && this.pw1() === this.pw2()]);
  protected readonly pwErr = computed(() => this.pwTried() && !this.checks().every(Boolean));

  constructor() {
    const route = inject(ActivatedRoute);
    const isReset = route.snapshot.data['mode'] === 'reset';
    this.token = isReset ? route.snapshot.queryParamMap.get('token') : null;
    if (!isReset) return;
    this.step.set(this.token ? 'reset' : 'expired');
    if (this.token) void this.router.navigate([], { relativeTo: route, queryParams: {}, replaceUrl: true });
  }

  protected onEmail(v: string): void { this.email.set(v); this.emailBad.set(false); this.limited.set(false); }

  protected async sendLink(e: Event): Promise<void> {
    e.preventDefault();
    if (this.busy()) return;
    if (!EMAIL.test(this.email())) { this.emailBad.set(true); return; }
    await this.run(async () => { await this.auth.forgotPassword(this.email()); this.go('sent'); });
  }

  protected async resend(): Promise<void> {
    if (this.busy()) return;
    await this.run(async () => { await this.auth.forgotPassword(this.email()); this.resent.set(true); });
  }

  protected async savePw(e: Event): Promise<void> {
    e.preventDefault();
    if (this.busy()) return;
    this.pwTried.set(true);
    this.pwFieldErr.set(null);
    if (!this.checks().every(Boolean)) return;
    await this.run(async () => { await this.auth.resetPassword(this.token ?? '', this.pw1()); this.go('done'); });
  }

  /** "Use a different email" stays here; "Get a new link" leaves the reset route. */
  protected toRequest(): void {
    if (this.step() === 'expired') void this.router.navigateByUrl('/forgot-password');
    else this.go('request');
  }

  private async run(call: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.formErr.set(null);
    try {
      await call();
    } catch (err) {
      const code = err instanceof HttpErrorResponse ? (err.error as { error?: string } | null)?.error : undefined;
      if (code === 'too_many_attempts') { this.limited.set(true); return; }
      if (code === 'invalid_reset_token') { this.go('expired'); return; }
      const m = errorMessage(err);
      if (m.fields['email']) this.emailBad.set(true);
      else if (m.fields['newPassword']) this.pwFieldErr.set(m.fields['newPassword']);
      else this.formErr.set(m.form ?? 'Something went wrong. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  private go(step: Step): void {
    this.step.set(step);
    this.resent.set(false);
    this.limited.set(false);
    this.pwTried.set(false);
    this.showPw.set(false);
    // the whole view changes: move focus to the new heading so screen readers hear it
    afterNextRender(() => this.host.nativeElement.querySelector('h1')?.focus(), { injector: this.injector });
  }
}

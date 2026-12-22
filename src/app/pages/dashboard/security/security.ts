import { KeyValuePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { AccountService, Session, day, deviceName, isPhone, when } from '../../../core/account.service';
import { FormErrors, errorMessage } from '../../../core/auth.service';
import { PASSWORD_RULES, passwordChecks } from '../../../core/password-rules';
import { ToastService } from '../../../core/toast.service';
import { Dialog } from '../../../components/dialog/dialog';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-security',
  imports: [Dialog, Icon, KeyValuePipe],
  templateUrl: './security.html',
  styleUrls: ['../dashboard-ui.css', './security.css'],
})
export class Security {
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);
  protected readonly lock = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';
  protected readonly screen = 'M5 5h14v10H5zM2.5 19h19';
  protected readonly phone = 'M8 3h8v18H8zM11 18h2';

  protected readonly sessions = signal<Session[] | null>(null);
  protected readonly loadError = signal(false);
  protected readonly others = computed(() => (this.sessions() ?? []).filter(s => !s.current).length);
  protected readonly deviceName = deviceName;
  protected readonly isPhone = isPhone;
  protected readonly when = when;
  protected readonly day = day;

  protected readonly pwOpen = signal(false);
  protected readonly cur = signal('');
  protected readonly pw = signal('');
  protected readonly rules = PASSWORD_RULES;
  protected readonly checks = computed(() => passwordChecks(this.pw()));
  protected readonly pwOk = computed(() => !!this.cur() && this.checks().every(Boolean));
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try { this.sessions.set(await this.account.sessions()); this.loadError.set(false); } catch { this.loadError.set(true); }
  }

  protected openPassword(): void {
    this.cur.set(''); this.pw.set(''); this.errors.set({ fields: {} });
    this.pwOpen.set(true);
  }

  protected async savePassword(e: Event): Promise<void> {
    e.preventDefault();
    if (!this.pwOk() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      await this.account.changePassword(this.cur(), this.pw());
      this.pwOpen.set(false);
      this.toast.say('Password changed. Your other devices are signed out.');
      await this.load();
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  protected async end(s: Session): Promise<void> {
    await this.run(() => this.account.endSession(s.id), `Signed out of ${deviceName(s.userAgent)}.`);
  }

  protected async endOthers(): Promise<void> {
    await this.run(() => this.account.endOtherSessions(), 'Signed out everywhere else.');
  }

  private async run(call: () => Promise<unknown>, done: string): Promise<void> {
    try { await call(); this.toast.say(done); } catch (err) { this.toast.say(errorMessage(err).form ?? 'Something went wrong. Please try again.'); }
    await this.load();
  }
}

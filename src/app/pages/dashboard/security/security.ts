import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService, FormErrors, errorMessage } from '../../../core/auth.service';
import { PASSWORD_RULES, passwordChecks } from '../../../core/password-rules';
import { Session, device, sessions } from '../../../core/sessions';
import { Toast } from '../../../core/toast';
import { Icon } from '../../../components/icon/icon';

/** A linked Google or GitHub account; email and username are null until the provider sends them. */
interface Identity { provider: string; linkedAt: string; email: string | null; username: string | null; }

const PROVIDERS: Record<string, string> = { google: 'Google', github: 'GitHub' };

@Component({
  selector: 'app-security',
  imports: [Icon, DatePipe],
  templateUrl: './security.html',
  styleUrl: '../dashboard-ui.css',
})
export class Security {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(Toast);
  private readonly auth = inject(AuthService);
  /** False for a Google/GitHub-only account: the dialog sets a first password, with no current one. */
  protected readonly hasPassword = computed(() => this.auth.user()?.hasPassword ?? true);
  protected readonly lock = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';
  protected readonly screen = 'M5 5h14v10H5zM2.5 19h19';
  protected readonly phone = 'M8 3h8v18H8zM11 18h2';
  protected readonly device = device;

  protected readonly sessions = sessions();
  protected readonly others = computed(() => this.sessions.value().some(s => !s.current));

  protected readonly identities = httpResource<Identity[]>(() => '/api/account/identities', { defaultValue: [] });
  protected readonly providerName = (p: string) => PROVIDERS[p] ?? p;

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('pwDlg');
  protected readonly rules = PASSWORD_RULES;
  protected readonly cur = signal('');
  protected readonly pw = signal('');
  protected readonly checks = computed(() => passwordChecks(this.pw()));
  protected readonly pwOk = computed(() => (!this.hasPassword() || !!this.cur()) && this.checks().every(Boolean));
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  protected async signOut(s: Session): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`/api/account/sessions/${s.id}`));
    } catch (e) {
      // 404: already gone, which is what was asked for
      if (!(e instanceof HttpErrorResponse && e.status === 404)) return this.toast.say(errorMessage(e).form ?? 'Something went wrong.');
    }
    this.sessions.reload();
    this.toast.say(`Signed out of ${device(s.userAgent).label}.`);
  }

  protected async signOutOthers(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/account/sessions/revoke-others', null));
      this.sessions.reload();
      this.toast.say('Signed out everywhere else.');
    } catch (e) {
      this.toast.say(errorMessage(e).form ?? 'Something went wrong.');
    }
  }

  protected async unlink(i: Identity): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`/api/account/identities/${i.provider}`));
    } catch (e) {
      // 404: already unlinked, which is what was asked for
      if (!(e instanceof HttpErrorResponse && e.status === 404)) return this.toast.say(errorMessage(e).form ?? 'Something went wrong.');
    }
    this.identities.reload();
    this.toast.say(`${this.providerName(i.provider)} unlinked.`);
  }

  protected openPassword(): void {
    this.cur.set('');
    this.pw.set('');
    this.errors.set({ fields: {} });
    this.dlg().nativeElement.showModal();
  }

  protected closePassword(): void { this.dlg().nativeElement.close(); }

  protected async changePassword(e: Event): Promise<void> {
    e.preventDefault();
    if (!this.pwOk() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      const first = !this.hasPassword();
      await firstValueFrom(this.http.post('/api/account/password', first ? { newPassword: this.pw() } : { currentPassword: this.cur(), newPassword: this.pw() }));
      if (first) this.auth.user.update(u => u && { ...u, hasPassword: true });
      this.closePassword();
      this.sessions.reload();
      this.toast.say(`${first ? 'Password set' : 'Password changed'}. Your other devices are signed out.`);
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}

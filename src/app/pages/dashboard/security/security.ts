import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { FormErrors, errorMessage } from '../../../core/auth.service';
import { PASSWORD_RULES, passwordChecks } from '../../../core/password-rules';
import { Session, device, sessions } from '../../../core/sessions';
import { Toast } from '../../../core/toast';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-security',
  imports: [Icon, DatePipe],
  templateUrl: './security.html',
  styleUrl: '../dashboard-ui.css',
})
export class Security {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(Toast);
  protected readonly lock = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';
  protected readonly screen = 'M5 5h14v10H5zM2.5 19h19';
  protected readonly phone = 'M8 3h8v18H8zM11 18h2';
  protected readonly device = device;

  protected readonly sessions = sessions();
  protected readonly others = computed(() => this.sessions.value().some(s => !s.current));

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('pwDlg');
  protected readonly rules = PASSWORD_RULES;
  protected readonly cur = signal('');
  protected readonly pw = signal('');
  protected readonly checks = computed(() => passwordChecks(this.pw()));
  protected readonly pwOk = computed(() => !!this.cur() && this.checks().every(Boolean));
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
      await firstValueFrom(this.http.post('/api/account/password', { currentPassword: this.cur(), newPassword: this.pw() }));
      this.closePassword();
      this.sessions.reload();
      this.toast.say('Password changed. Your other devices are signed out.');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}

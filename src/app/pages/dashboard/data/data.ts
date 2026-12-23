import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, errorMessage } from '../../../core/auth.service';
import { Toast } from '../../../core/toast';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-data',
  imports: [Icon],
  templateUrl: './data.html',
  styleUrl: '../dashboard-ui.css',
})
export class Data {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly download = 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16';
  protected readonly bin = 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13';

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('delDlg');
  /** The password, or the account email for a Google/GitHub-only account. */
  protected readonly password = signal('');
  protected readonly hasPassword = computed(() => this.auth.user()?.hasPassword ?? true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  /** Through HttpClient, not a plain link, so an expired access cookie is refreshed first. */
  protected async exportData(): Promise<void> {
    try {
      const blob = await firstValueFrom(this.http.get('/api/account/export', { responseType: 'blob' }));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'colony-account.json';
      a.click();
      URL.revokeObjectURL(a.href);
      this.toast.say('Download started: colony-account.json');
    } catch (e) {
      this.toast.say(errorMessage(e).form ?? 'Something went wrong.');
    }
  }

  protected openDelete(): void {
    this.password.set('');
    this.error.set('');
    this.dlg().nativeElement.showModal();
  }

  protected closeDelete(): void { this.dlg().nativeElement.close(); }

  protected async deleteAccount(e: Event): Promise<void> {
    e.preventDefault();
    if (!this.password() || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.deleteAccount(this.hasPassword() ? { password: this.password() } : { email: this.password() });
      this.closeDelete();
      await this.router.navigateByUrl('/login');
    } catch (err) {
      const m = errorMessage(err);
      // with no password, invalid_password means the email didn't match
      const emailWrong = !this.hasPassword() && err instanceof HttpErrorResponse && err.error?.error === 'invalid_password';
      this.error.set(emailWrong ? 'That isn’t the email on this account.' : m.form ?? Object.values(m.fields)[0] ?? '');
    } finally {
      this.busy.set(false);
    }
  }
}

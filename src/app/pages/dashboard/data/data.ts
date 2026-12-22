import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountService } from '../../../core/account.service';
import { FormErrors, errorMessage } from '../../../core/auth.service';
import { ToastService } from '../../../core/toast.service';
import { Dialog } from '../../../components/dialog/dialog';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-data',
  imports: [Dialog, Icon],
  templateUrl: './data.html',
  styleUrl: '../dashboard-ui.css',
})
export class Data {
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly download = 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16';
  protected readonly bin = 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13';

  protected readonly delOpen = signal(false);
  protected readonly delPw = signal('');
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  protected async exportData(): Promise<void> {
    try {
      await this.account.exportData();
      this.toast.say('Download started: colony-account.json');
    } catch (err) {
      this.toast.say(errorMessage(err).form ?? 'Something went wrong. Please try again.');
    }
  }

  protected openDelete(): void {
    this.delPw.set(''); this.errors.set({ fields: {} });
    this.delOpen.set(true);
  }

  protected async confirmDelete(e: Event): Promise<void> {
    e.preventDefault();
    if (!this.delPw() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      await this.account.deleteAccount(this.delPw());
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}

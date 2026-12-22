import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { AccountService } from '../../../core/account.service';
import { AuthService, FormErrors, errorMessage } from '../../../core/auth.service';
import { Theme, ThemeService } from '../../../core/theme.service';
import { ToastService } from '../../../core/toast.service';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [Icon],
  templateUrl: './profile.html',
  styleUrls: ['../dashboard-ui.css', './profile.css'],
})
export class Profile {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly account = inject(AccountService);
  private readonly toast = inject(ToastService);
  protected readonly user = this.auth.user;
  /** The name being edited; resets whenever the saved name changes. */
  protected readonly draft = linkedSignal(() => this.user()?.name ?? '');
  protected readonly unchanged = computed(() => !this.draft().trim() || this.draft().trim() === this.user()?.name);
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });
  protected readonly camera = 'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z';

  protected setTheme(t: Theme): void { if (this.theme.theme() !== t) this.theme.toggle(); }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.unchanged() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      await this.account.updateName(this.draft().trim());
      this.toast.say('Name saved.');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}

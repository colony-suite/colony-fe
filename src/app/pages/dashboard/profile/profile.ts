import { Component, inject, linkedSignal, signal } from '@angular/core';
import { AuthService, FormErrors, errorMessage } from '../../../core/auth.service';
import { Theme, ThemeService } from '../../../core/theme.service';
import { Toast } from '../../../core/toast';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [Icon],
  templateUrl: './profile.html',
  styleUrls: ['../dashboard-ui.css', './profile.css'],
})
export class Profile {
  protected readonly auth = inject(AuthService);
  protected readonly user = this.auth.user;
  protected readonly theme = inject(ThemeService);
  private readonly toast = inject(Toast);
  protected readonly camera = 'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z';

  /** The name being edited; follows the saved name until the user types. */
  protected readonly draft = linkedSignal(() => this.user()?.name ?? '');
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  protected unchanged(): boolean { return !this.draft().trim() || this.draft().trim() === this.user()?.name; }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.unchanged() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      await this.auth.updateName(this.draft().trim());
      this.toast.say('Name saved.');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  protected setTheme(t: Theme): void { if (this.theme.theme() !== t) this.theme.toggle(); }
}

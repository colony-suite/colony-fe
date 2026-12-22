import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../core/auth.service';
import { Theme, ThemeService } from '../../../core/theme.service';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [Icon],
  templateUrl: './profile.html',
  styleUrls: ['../dashboard-ui.css', './profile.css'],
})
export class Profile {
  protected readonly user = inject(AuthService).user;
  protected readonly theme = inject(ThemeService);
  protected readonly initial = computed(() => (this.user()?.name.trim()[0] ?? '?').toUpperCase());
  protected readonly camera = 'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z';

  protected setTheme(t: Theme): void { if (this.theme.theme() !== t) this.theme.toggle(); }
}

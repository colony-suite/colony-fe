import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { Icon } from '../../components/icon/icon';
import { LogoMark } from '../../components/logo-mark/logo-mark';

/** Account dashboard shell: side menu (bottom bar on phones), header, and the routed tab. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, LogoMark],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard-ui.css', './dashboard.css'],
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly menuOpen = signal(false);
  protected readonly initial = computed(() => (this.auth.user()?.name.trim()[0] ?? '?').toUpperCase());
  protected readonly signOutIcon = 'M14 4H5v16h9M10 12h11M17.5 8.5L21 12l-3.5 3.5';

  protected readonly tabs = [
    { path: '/dashboard', label: 'Overview', icon: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z' },
    { path: '/dashboard/tools', label: 'Tools', icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
    { path: '/dashboard/profile', label: 'Profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5' },
    { path: '/dashboard/security', label: 'Security', icon: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3' },
    { path: '/dashboard/data', label: 'Data', icon: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16' },
  ];

  protected async signOut(): Promise<void> {
    this.menuOpen.set(false);
    // the session is cleared locally even if the request fails
    await this.auth.logout().catch(() => {});
    await this.router.navigateByUrl('/login');
  }
}

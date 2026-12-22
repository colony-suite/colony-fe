import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SITE } from '../../core/site.config';
import { ThemeService } from '../../core/theme.service';
import { Icon } from '../icon/icon';
import { LogoMark } from '../logo-mark/logo-mark';

interface NavItem { label: string; route: string; fragment?: string; icon: string; }

@Component({
  selector: 'app-site-nav',
  imports: [RouterLink, RouterLinkActive, Icon, LogoMark],
  templateUrl: './site-nav.html',
  host: { '(document:keydown.escape)': 'acctOpen.set(false)' },
  styleUrl: './site-nav.css',
})
export class SiteNav {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly github = SITE.githubUrl;
  protected readonly menuOpen = signal(false);
  protected readonly acctOpen = signal(false);
  protected readonly dashIcon = 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z';
  protected readonly signOutIcon = 'M14 4H5v16h9M10 12h11M17.5 8.5L21 12l-3.5 3.5';

  protected readonly items: NavItem[] = [
    { label: 'Around the pond', route: '/', fragment: 'pond', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M3 12h18' },
    { label: 'How it grows', route: '/', fragment: 'grow', icon: 'M3 21h18M5 21V11l7-6 7 6v10M10 21v-5h4v5' },
    { label: 'Install', route: '/', fragment: 'install', icon: 'M12 4v11M7 10l5 5 5-5M5 20h14' },
    { label: 'Tools', route: '/tools', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
    { label: 'Docs', route: '/docs', icon: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5' },
  ];

  protected closeMenu(): void { this.menuOpen.set(false); }

  protected async logout(): Promise<void> {
    this.acctOpen.set(false);
    // the session is cleared locally even if the request fails
    await this.auth.logout().catch(() => {});
    await this.router.navigateByUrl('/');
  }
}

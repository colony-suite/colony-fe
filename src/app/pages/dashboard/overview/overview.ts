import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService, CatalogueTool, ToolSignIn, day, when } from '../../../core/account.service';
import { AuthService } from '../../../core/auth.service';
import { TOOLS } from '../../../core/tools';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, Icon],
  templateUrl: './overview.html',
  styleUrls: ['../dashboard-ui.css', './overview.css'],
})
export class Overview {
  private readonly account = inject(AccountService);
  protected readonly auth = inject(AuthService);
  protected readonly user = this.auth.user;
  protected readonly arrow = 'M5 12h14M13 6l6 6-6 6';
  protected readonly when = when;
  protected readonly day = day;

  protected readonly signIns = signal<ToolSignIn[]>([]);
  private readonly catalogue = signal<CatalogueTool[]>([]);
  protected readonly devices = signal<number | null>(null);
  /** Cache, once colony-be lists it as available: the empty state links to it. */
  protected readonly cache = computed(() => this.catalogue().find(t => t.id === 'cache' && t.status === 'available'));
  /** Everything the catalogue doesn't list as available yet. */
  protected readonly soon = computed(() => {
    const live = new Set(this.catalogue().filter(t => t.status === 'available').map(t => t.name));
    return TOOLS.filter(t => !live.has(t.name));
  });

  constructor() {
    // each card degrades on its own: a failed call leaves its empty/unknown state
    this.account.toolSignIns().then(v => this.signIns.set(v), () => {});
    this.account.catalogue().then(v => this.catalogue.set(v), () => {});
    this.account.sessions().then(v => this.devices.set(v.length), () => {});
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { AccountService, CatalogueTool, ToolSignIn, when } from '../../../core/account.service';
import { TOOLS } from '../../../core/tools';

@Component({
  selector: 'app-dashboard-tools',
  templateUrl: './tools.html',
  styleUrl: '../dashboard-ui.css',
})
export class DashboardTools {
  private readonly account = inject(AccountService);
  protected readonly when = when;
  protected readonly signIns = signal<ToolSignIn[] | null>(null);
  private readonly catalogue = signal<CatalogueTool[]>([]);
  protected readonly soon = computed(() => {
    const live = new Set(this.catalogue().filter(t => t.status === 'available').map(t => t.name));
    return TOOLS.filter(t => !live.has(t.name));
  });

  constructor() {
    this.account.toolSignIns().then(v => this.signIns.set(v), () => this.signIns.set([]));
    this.account.catalogue().then(v => this.catalogue.set(v), () => {});
  }
}

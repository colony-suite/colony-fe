import { Component, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { catalogue, signedInTools } from '../../../core/tools';

@Component({
  selector: 'app-dashboard-tools',
  imports: [DatePipe],
  templateUrl: './tools.html',
  styleUrl: '../dashboard-ui.css',
  styles: 'table { width: 100%; min-width: 520px; border-collapse: collapse; text-align: left; } th, td { padding: 14px 0; border-top: 1px solid var(--line); } thead th { padding: 8px 0; border: none; font-weight: 400; } .scroll { overflow-x: auto; margin-top: 18px; }',
})
export class DashboardTools {
  private readonly all = catalogue();
  protected readonly signedIn = signedInTools();
  protected readonly soon = computed(() => this.all.value().filter(t => t.status === 'coming_soon'));
}

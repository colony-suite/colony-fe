import { Component } from '@angular/core';
import { TOOLS } from '../../../core/tools';

@Component({
  selector: 'app-dashboard-tools',
  templateUrl: './tools.html',
  styleUrl: '../dashboard-ui.css',
})
export class DashboardTools {
  protected readonly tools = TOOLS;
}

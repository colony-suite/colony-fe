import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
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
  protected readonly user = inject(AuthService).user;
  protected readonly initial = computed(() => (this.user()?.name.trim()[0] ?? '?').toUpperCase());
  protected readonly tools = TOOLS;
  protected readonly arrow = 'M5 12h14M13 6l6 6-6 6';
}

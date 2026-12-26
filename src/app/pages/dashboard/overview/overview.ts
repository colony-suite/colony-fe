import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { catalogue, signedInTools } from '../../../core/tools';
import { sessions } from '../../../core/sessions';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, Icon, DatePipe],
  templateUrl: './overview.html',
  styleUrls: ['../dashboard-ui.css', './overview.css'],
})
export class Overview {
  protected readonly auth = inject(AuthService);
  protected readonly user = this.auth.user;
  private readonly all = catalogue();
  protected readonly signedIn = signedInTools();
  private readonly devices = sessions();
  protected readonly soon = computed(() => this.all.value().filter(t => t.status === 'coming_soon'));
  /** The first tool that can be opened, for the empty state's button. */
  protected readonly first = computed(() => this.all.value().find(t => t.status === 'available' && t.url));
  protected readonly deviceCount = computed(() => this.devices.value().length);
  protected readonly arrow = 'M5 12h14M13 6l6 6-6 6';
}

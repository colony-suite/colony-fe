import { Component } from '@angular/core';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-security',
  imports: [Icon],
  templateUrl: './security.html',
  styleUrl: '../dashboard-ui.css',
})
export class Security {
  protected readonly lock = 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3';
  protected readonly screen = 'M5 5h14v10H5zM2.5 19h19';
}

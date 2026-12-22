import { Component } from '@angular/core';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-data',
  imports: [Icon],
  templateUrl: './data.html',
  styleUrl: '../dashboard-ui.css',
})
export class Data {
  protected readonly download = 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 20h16';
  protected readonly bin = 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13';
}

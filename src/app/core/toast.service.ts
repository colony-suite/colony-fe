import { Injectable, signal } from '@angular/core';

/** One short status message at a time, shown by the dashboard shell. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly text = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  say(text: string): void {
    clearTimeout(this.timer);
    this.text.set(text);
    this.timer = setTimeout(() => this.text.set(''), 3500);
  }
}

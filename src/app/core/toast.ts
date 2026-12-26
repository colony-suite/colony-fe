import { Injectable, signal } from '@angular/core';

/** One short message at a time, shown by the dashboard shell. */
@Injectable({ providedIn: 'root' })
export class Toast {
  readonly message = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  say(text: string): void {
    clearTimeout(this.timer);
    this.message.set(text);
    this.timer = setTimeout(() => this.message.set(''), 3500);
  }
}

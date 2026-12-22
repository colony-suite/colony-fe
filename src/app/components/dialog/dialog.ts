import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, viewChild } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * A modal on the native <dialog>: focus trap, Escape and focus return come from the browser.
 * Render it with @if; it opens when created and emits `closed` on Escape, the close button or a backdrop click.
 */
@Component({
  selector: 'app-dialog',
  imports: [Icon],
  template: `
    <dialog #dlg [attr.aria-label]="title()" (close)="closed.emit()" (click)="backdrop($event)">
      <div class="body">
        <button type="button" class="x" aria-label="Close" (click)="dlg.close()"><app-icon name="close" /></button>
        <h2>{{ title() }}</h2>
        <ng-content />
      </div>
    </dialog>
  `,
  styles: `
    dialog { width: calc(100% - 40px); max-width: 560px; padding: 0; border: none; border-radius: 6px; background: var(--card); color: var(--text); box-shadow: 0 30px 80px rgba(0, 0, 0, .3); animation: in .4s cubic-bezier(.2, .8, .2, 1); }
    dialog::backdrop { background: rgba(20, 28, 34, .5); }
    .body { position: relative; padding: 32px; }
    .x { position: absolute; top: 20px; right: 20px; width: 44px; height: 44px; border-radius: 6px; border: none; background: var(--chip); color: var(--ink); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
    .x:hover { background: var(--hover); }
    h2 { font-family: Fraunces, Georgia, serif; font-weight: 500; font-size: 28px; line-height: 1.1; letter-spacing: -.6px; color: var(--ink); margin: 4px 56px 20px 0; }
    @keyframes in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { dialog { animation: none; } }
    @media (max-width: 640px) { .body { padding: 22px; } }
  `,
})
export class Dialog implements AfterViewInit, OnDestroy {
  readonly title = input.required<string>();
  readonly closed = output<void>();
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  /** A click on the <dialog> itself (not its body) is the backdrop. Returns nothing: an Angular handler returning false cancels the click, which would block form submits inside. */
  protected backdrop(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.dlg().nativeElement.close();
  }

  ngAfterViewInit(): void { this.dlg().nativeElement.showModal(); }
  /** Closing (not just removing) hands focus back to whatever opened it. */
  ngOnDestroy(): void { this.dlg().nativeElement.close(); }
}

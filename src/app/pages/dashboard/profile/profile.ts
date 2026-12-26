import { Component, ElementRef, Injector, afterNextRender, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, FormErrors, errorMessage } from '../../../core/auth.service';
import { socialUrl } from '../../auth/auth';
import { Theme, ThemeService } from '../../../core/theme.service';
import { Toast } from '../../../core/toast';
import { Icon } from '../../../components/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [Icon],
  templateUrl: './profile.html',
  styleUrls: ['../dashboard-ui.css', './profile.css'],
  // Back from the provider can restore this page from the bfcache with the buttons still busy.
  host: { '(window:pageshow)': 'mailBusy.set(false)' },
})
export class Profile {
  protected readonly auth = inject(AuthService);
  protected readonly user = this.auth.user;
  protected readonly theme = inject(ThemeService);
  private readonly toast = inject(Toast);
  protected readonly camera = 'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z';

  /** The name being edited; follows the saved name until the user types. */
  protected readonly draft = linkedSignal(() => this.user()?.name ?? '');
  protected readonly busy = signal(false);
  protected readonly errors = signal<FormErrors>({ fields: {} });

  protected unchanged(): boolean { return !this.draft().trim() || this.draft().trim() === this.user()?.name; }

  protected async save(e: Event): Promise<void> {
    e.preventDefault();
    if (this.unchanged() || this.busy()) return;
    this.busy.set(true);
    this.errors.set({ fields: {} });
    try {
      await this.auth.updateName(this.draft().trim());
      this.toast.say('Name saved.');
    } catch (err) {
      this.errors.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  private readonly photoDlg = viewChild.required<ElementRef<HTMLDialogElement>>('photoDlg');
  /** The picked file and its preview (an object URL), before it is saved. */
  private file: File | null = null;
  protected readonly shot = signal<string | null>(null);
  protected readonly shotErr = signal('');
  protected readonly over = signal(false);
  protected readonly photoBusy = signal(false);

  protected openPhoto(): void {
    this.take(null);
    this.photoDlg().nativeElement.showModal();
  }

  protected closePhoto(): void { this.photoDlg().nativeElement.close(); }

  /** Same limits as the backend; it checks the bytes again. */
  protected take(f: File | null | undefined): void {
    this.shotErr.set('');
    if (f && !['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return this.shotErr.set('That file isn’t a PNG, JPG or WebP. Try another one.');
    if (f && f.size > 2 * 1024 * 1024) return this.shotErr.set('That photo is over 2 MB. Try a smaller one.');
    const old = this.shot();
    if (old) URL.revokeObjectURL(old);
    this.file = f ?? null;
    this.shot.set(f ? URL.createObjectURL(f) : null);
  }

  protected drop(e: DragEvent): void {
    e.preventDefault();
    this.over.set(false);
    this.take(e.dataTransfer?.files[0]);
  }

  protected async savePhoto(e: Event): Promise<void> {
    e.preventDefault();
    if (!this.file || this.photoBusy()) return;
    await this.photo(() => this.auth.uploadAvatar(this.file!), 'Photo updated.');
  }

  protected removePhoto(): Promise<void> { return this.photo(() => this.auth.removeAvatar(), 'Photo removed.'); }

  private async photo(call: () => Promise<void>, done: string): Promise<void> {
    this.photoBusy.set(true);
    this.shotErr.set('');
    try {
      await call();
      this.closePhoto();
      this.take(null);
      this.toast.say(done);
    } catch (err) {
      this.shotErr.set(errorMessage(err).form ?? 'Something went wrong. Please try again.');
    } finally {
      this.photoBusy.set(false);
    }
  }

  private readonly http = inject(HttpClient);
  private readonly emailDlg = viewChild.required<ElementRef<HTMLDialogElement>>('emailDlg');
  protected readonly newEmail = signal('');
  protected readonly pw = signal('');
  protected readonly mailBusy = signal(false);
  protected readonly mailErr = signal<FormErrors>({ fields: {} });
  /** Set on `reauth_required`: the linked providers to sign in with again. */
  protected readonly reauth = signal<('google' | 'github')[] | null>(null);
  protected readonly providerName = (p: string) => ({ google: 'Google', github: 'GitHub' })[p] ?? p;

  constructor() {
    // back from signing in again: reopen the dialog, then drop the param
    if (inject(ActivatedRoute).snapshot.queryParamMap.get('change_email')) {
      afterNextRender(() => this.openEmail(), { injector: inject(Injector) });
      void inject(Router).navigate([], { queryParams: { change_email: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  protected openEmail(): void {
    this.newEmail.set('');
    this.pw.set('');
    this.mailErr.set({ fields: {} });
    this.reauth.set(null);
    this.emailDlg().nativeElement.showModal();
  }

  protected closeEmail(): void { this.emailDlg().nativeElement.close(); }

  protected async changeEmail(e: Event): Promise<void> {
    e.preventDefault();
    const email = this.newEmail().trim();
    if (!email || this.mailBusy()) return;
    this.mailBusy.set(true);
    this.mailErr.set({ fields: {} });
    try {
      await this.auth.changeEmail(email, this.user()?.hasPassword ? this.pw() : undefined);
      this.closeEmail();
      this.toast.say(`Check ${email} for a link to confirm it.`);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.error?.error === 'reauth_required') {
        try {
          const ids = await firstValueFrom(this.http.get<{ provider: 'google' | 'github' }[]>('/api/account/identities'));
          this.reauth.set(ids.map(i => i.provider));
        } catch (e2) {
          this.mailErr.set(errorMessage(e2));
        }
      } else {
        this.mailErr.set(errorMessage(err));
      }
    } finally {
      this.mailBusy.set(false);
    }
  }

  /** A full page navigation; a fresh sign-in comes back here with the dialog open. */
  protected signInAgain(p: 'google' | 'github'): void {
    this.mailBusy.set(true);
    location.assign(socialUrl(p, `${location.origin}/dashboard/profile?change_email=1`));
  }

  protected setTheme(t: Theme): void { if (this.theme.theme() !== t) this.theme.toggle(); }
}

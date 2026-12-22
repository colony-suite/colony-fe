import { Component, input } from '@angular/core';

const WAVE1 = 'M0,800 q20,-10 40,0' + ' t40,0'.repeat(35);
const WAVE2 = 'M60,850 q20,-10 40,0' + ' t40,0'.repeat(35);

/** The Pond scene behind the account pages (login, signup, forgot password). */
@Component({
  selector: 'app-pond-scene',
  host: { '[class.open-water]': 'openWater()' },
  template: `
    <svg aria-hidden="true" viewBox="0 0 1440 960" preserveAspectRatio="xMidYMax slice">
      <rect width="1440" height="960" class="sky"/>
      <g class="stars"><circle cx="90" cy="70" r="2"/><circle cx="210" cy="140" r="1.5"/><circle cx="340" cy="60" r="2"/><circle cx="560" cy="90" r="1.6"/><circle cx="720" cy="40" r="1.5"/><circle cx="860" cy="120" r="2"/><circle cx="1010" cy="60" r="1.5"/><circle cx="1180" cy="140" r="2"/><circle cx="1330" cy="70" r="1.6"/><circle cx="640" cy="190" r="1.2"/></g>
      <circle class="sun" [attr.cx]="sun()[0]" [attr.cy]="sun()[1]" r="58"/>
      <g class="moon"><circle [attr.cx]="sun()[0]" [attr.cy]="sun()[1]" r="46" fill="#EEE9E2"/><circle [attr.cx]="sun()[0] + 20" [attr.cy]="sun()[1] - 14" r="42" class="skyf"/></g>
      <path class="h1" d="M0 640 C220 560 420 590 640 620 C860 650 1080 570 1440 600 L1440 960 L0 960Z"/>
      <path class="tr" d="M40 650 l48 -150 l48 150z M980 650 l48 -150 l48 150z M1060 650 l48 -150 l48 150z M1150 650 l48 -150 l48 150z M1250 650 l48 -150 l48 150z M1340 650 l48 -150 l48 150z"/>
      <path class="h2" d="M0 720 C260 680 520 700 760 712 C1000 724 1220 690 1440 700 L1440 960 L0 960Z"/>
      <path class="tr2" d="M0 735 l38 -120 l38 120z M70 735 l38 -120 l38 120z M1100 735 l38 -120 l38 120z M1200 735 l38 -120 l38 120z M1380 735 l38 -120 l38 120z"/>
      <g class="lodge" transform="translate(250 640)"><rect class="lc" x="104" y="0" width="56" height="26" rx="13"/><rect class="lb2" x="70" y="36" width="124" height="26" rx="13"/><rect class="lb2" x="40" y="72" width="184" height="26" rx="13"/><rect class="lb2" x="12" y="108" width="240" height="26" rx="13"/></g>
      <rect x="0" y="770" width="1440" height="190" class="pond"/>
      <path class="wave lw" [attr.d]="wave1" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path class="wave lw" [attr.d]="wave2" fill="none" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <g class="swim"><g transform="translate(1500 835)"><ellipse cx="0" cy="0" rx="24" ry="9" fill="#8A5A42"/><circle cx="-20" cy="-5" r="9" fill="#8A5A42"/><circle cx="-24" cy="-7" r="1.8" fill="#1C2329"/><path d="M26,0 q18,-2 28,5" stroke="#6E4634" stroke-width="8" stroke-linecap="round" fill="none"/></g></g>
    </svg>
  `,
  styles: `
    :host { position: absolute; inset: 0; display: block; }
    svg { width: 100%; height: 100%; display: block; }
    .sky, .skyf { fill: #F1E7DB; } :host-context(.dark) .sky, :host-context(.dark) .skyf { fill: #182026; }
    .stars circle { fill: #EEE9E2; } .stars { display: none; } :host-context(.dark) .stars { display: inline; }
    .sun { fill: #D9A07E; } :host-context(.dark) .sun { display: none; } .moon { display: none; } :host-context(.dark) .moon { display: inline; }
    .h1 { fill: #E2D6C7; } :host-context(.dark) .h1 { fill: #232C33; } .h2 { fill: #D3C4B1; } :host-context(.dark) .h2 { fill: #28323A; }
    .tr { fill: #B9C4C9; } :host-context(.dark) .tr { fill: #2C3840; } .tr2 { fill: #8FA3AD; } :host-context(.dark) .tr2 { fill: #36444D; }
    .lb2 { fill: #33404A; } :host-context(.dark) .lb2 { fill: #4A5862; }
    .pond { fill: #C9D5DB; } :host-context(.dark) .pond { fill: #222D34; }
    .wave { stroke-dasharray: 6 8; animation: flow 2s linear infinite; } @keyframes flow { to { stroke-dashoffset: -28; } }
    .swim { animation: swim 22s linear infinite; } @keyframes swim { from { transform: translateX(0); } to { transform: translateX(-1700px); } }
    @media (max-width: 980px) { :host(.open-water) .lodge { transform: translate(588px, 640px); } }
    @media (max-width: 640px) { :host(.open-water) .stars { display: none; } }
    @media (prefers-reduced-motion: reduce) { .wave, .swim { animation: none !important; } }
  `,
})
export class PondScene {
  /** Sun (and moon) centre: [x, y] in the 1440×960 scene. */
  readonly sun = input<[number, number]>([560, 170]);
  /** Open water layout (forgot password): under 980 px the lodge moves to the middle, under 640 px the stars go. */
  readonly openWater = input(false);
  protected readonly wave1 = WAVE1;
  protected readonly wave2 = WAVE2;
}

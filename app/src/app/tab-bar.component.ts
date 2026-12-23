import { Component, input, output } from '@angular/core';
import { t } from './i18n';

export const TABS = ['price', 'cities', 'tools', 'settings'] as const;
export type Tab = (typeof TABS)[number];

const ICONS: Record<Tab, string> = {
  price: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M7 7h4M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3',
  cities: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  tools: 'M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.500-8.500M14.500 6.500a4 4 0 0 1 4-3l-2.500 2.500 1 2 2 1 2.500-2.500a4 4 0 0 1-2 4.500',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M10 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
};

@Component({
  selector: 'dd-tab-bar',
  template: `
    <nav [attr.aria-label]="t('nav.label')">
      @for (tab of tabs; track tab) {
      <button type="button" [class.on]="active() === tab" [attr.aria-current]="active() === tab ? 'page' : null"
        [attr.data-tab]="tab" (click)="choose.emit(tab)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons[tab]" /></svg>
        <span>{{ t('nav.' + tab) }}</span>
      </button>
      }
    </nav>
  `,
  styles: `
    nav {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      background: var(--dd-surface);
      border-top: 1px solid var(--dd-line);
      padding: 0.25rem 0.25rem calc(env(safe-area-inset-bottom) + 0.25rem);
    }
    button {
      appearance: none;
      border: 0;
      background: none;
      min-height: 52px;
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 0.15rem;
      border-radius: 0.875rem;
      color: var(--dd-soft);
      font: 600 0.75rem var(--dd-body);
    }
    button.on { color: var(--dd-brand-text); background: var(--dd-tint); }
    button:focus-visible { outline: 3px solid var(--dd-accent); outline-offset: -3px; }
    svg { width: 1.5rem; height: 1.5rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class TabBarComponent {
  readonly active = input.required<Tab>();
  readonly choose = output<Tab>();
  readonly tabs = TABS;
  readonly icons = ICONS;
  readonly t = t;
}

import { openingStatus } from '../core/hours/status.ts';
import type { Hours } from '../types/menu.ts';

export function initHours(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('[data-business-status]');
  if (!status?.dataset['schedule'] || !status.dataset['timeZone']) return;
  const evaluate = openingStatus(JSON.parse(status.dataset['schedule']) as Hours, status.dataset['timeZone']);
  if (!evaluate) return;
  const warnings = root.querySelectorAll<HTMLElement>('[data-closed-warning]');
  let timer: number | undefined;

  function update() {
    const open = evaluate!(new Date());
    status!.textContent = open ? 'Abierto ahora' : 'Cerrado ahora';
    status!.className = `tag tag--${open ? 'success' : 'error'}`;
    status!.hidden = false;
    for (const warning of warnings) warning.hidden = open;
  }

  function updateVisibility() {
    window.clearInterval(timer);
    if (document.hidden) return;
    update();
    timer = window.setInterval(update, 30_000);
  }
  document.addEventListener('visibilitychange', updateVisibility);
  updateVisibility();
}

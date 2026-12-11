const openers = new WeakMap<HTMLDialogElement, HTMLElement>();

export function initDialogs(root: HTMLElement) {
  for (const dialog of root.querySelectorAll<HTMLDialogElement>('dialog')) {
    for (const button of dialog.querySelectorAll('[data-close-dialog]')) {
      button.addEventListener('click', () => dialog.close());
    }
    dialog.addEventListener('close', () => {
      const opener = openers.get(dialog);
      if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
      else if (opener && !root.querySelector('dialog[open]')) root.querySelector<HTMLElement>('#catalogo')?.focus({ preventScroll: true });
      openers.delete(dialog);
    });
  }

  const viewport = window.visualViewport;
  if (!viewport) return;
  function updateViewport() {
    const layoutHeight = document.documentElement.clientHeight;
    root.style.setProperty('--view-height', `${viewport!.height}px`);
    root.style.setProperty('--keyboard-inset', `${Math.max(layoutHeight - viewport!.height - viewport!.offsetTop, 0)}px`);
  }
  viewport.addEventListener('resize', updateViewport);
  viewport.addEventListener('scroll', updateViewport);
  window.addEventListener('resize', updateViewport, { passive: true });
  updateViewport();
}

export function openDialog(dialog: HTMLDialogElement, opener: HTMLElement) {
  if (dialog.open) return;
  openers.set(dialog, opener);
  dialog.showModal();
  dialog.querySelector<HTMLElement>('[data-dialog-title]')?.focus({ preventScroll: true });
  const body = dialog.querySelector('.drawer__body');
  if (body) body.scrollTop = 0;
}

import { searchText } from '../core/catalog/index.ts';

export function initCatalog(root: HTMLElement) {
  const nav = root.querySelector<HTMLElement>('[data-categories]');
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-categories] a'));
  const categories = Array.from(root.querySelectorAll<HTMLElement>('[data-category]'));
  const linkByCategory = new Map(links.map(link => [link.dataset['categoryLink'], link]));
  let active = links[0];
  let pendingFrame = 0;

  function updateActive() {
    const edge = (nav?.getBoundingClientRect().bottom ?? 0) + 30;
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = links[0];
    for (const section of categories) {
      if (!section.hidden && (atEnd || section.getBoundingClientRect().top <= edge)) current = linkByCategory.get(section.dataset['category']);
    }
    if (current === active) return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    active = current;
    if (current && nav) {
      const track = current.parentElement!;
      const item = current.getBoundingClientRect();
      const area = track.getBoundingClientRect();
      if (item.left < area.left) track.scrollLeft += item.left - area.left - 8;
      if (item.right > area.right) track.scrollLeft += item.right - area.right + 8;
    }
  }

  window.addEventListener('scroll', () => {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(updateActive);
  }, { passive: true });
  window.addEventListener('resize', updateActive, { passive: true });

  const input = root.querySelector<HTMLInputElement>('#menu-search');
  const panel = root.querySelector<HTMLElement>('[data-search-panel]');
  const clear = root.querySelector<HTMLButtonElement>('[data-clear-search]');
  const status = root.querySelector<HTMLElement>('[data-search-status]');
  const empty = root.querySelector<HTMLElement>('[data-search-empty]');
  const promotions = root.querySelector<HTMLElement>('[data-promotions]');
  const groups = categories.map(section => ({
    section, link: linkByCategory.get(section.dataset['category']),
    entries: Array.from(section.querySelectorAll<HTMLElement>('[data-product]')).map(card => ({
      card,
      searchable: searchText(`${card.querySelector('[data-product-name]')?.textContent} ${card.querySelector('[data-product-description]')?.textContent}`),
    })),
  }));
  if (input && panel && clear && status && empty) {
    input.disabled = false;
    function filter() {
      const terms = searchText(input!.value).split(/\s+/).filter(Boolean);
      let matches = 0;
      for (const { section, link, entries } of groups) {
        let found = 0;
        for (const { card, searchable } of entries) {
          card.hidden = !terms.every(term => searchable.includes(term));
          if (!card.hidden) found++;
        }
        section.hidden = found === 0;
        if (link) link.hidden = section.hidden;
        matches += found;
      }
      empty!.hidden = matches !== 0;
      clear!.hidden = input!.value.length === 0;
      if (promotions) promotions.hidden = terms.length > 0;
      status!.textContent = terms.length ? `${matches} ${matches === 1 ? 'producto encontrado' : 'productos encontrados'}` : '';
      updateActive();
    }

    input.addEventListener('input', filter);
    function reset() { input!.value = ''; filter(); input!.focus(); }
    clear.addEventListener('click', reset);
    root.querySelector('[data-reset-search]')?.addEventListener('click', reset);
    filter();
  }

  const track = root.querySelector<HTMLElement>('[data-promo-track]');
  const actions = root.querySelector<HTMLElement>('[data-promo-actions]');
  if (track && actions) {
    const steps = Array.from(actions.querySelectorAll<HTMLButtonElement>('[data-promo-step]'));
    function update() {
      const max = track!.scrollWidth - track!.clientWidth;
      actions!.hidden = max <= 2;
      for (const button of steps) {
        button.setAttribute('aria-disabled', String(Number(button.dataset['promoStep']) < 0 ? track!.scrollLeft < 2 : track!.scrollLeft >= max - 2));
      }
    }
    for (const button of steps) button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const cardWidth = track.firstElementChild?.getBoundingClientRect().width ?? track.clientWidth;
      track.scrollBy({ left: Number(button.dataset['promoStep']) * (cardWidth + 12) });
    });
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
    update();
  }

  root.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) replaceFailedPhoto(event.target);
  }, true);
  for (const image of root.querySelectorAll<HTMLImageElement>('[data-food-image] img')) {
    if (image.complete && image.naturalWidth === 0) replaceFailedPhoto(image);
  }
  updateActive();
}

function replaceFailedPhoto(image: HTMLImageElement) {
  const wrapper = image.closest('[data-food-image]');
  if (!wrapper) return;
  image.hidden = true;
  const placeholder = wrapper.querySelector<HTMLElement>('.food-placeholder');
  if (placeholder) placeholder.hidden = false;
}

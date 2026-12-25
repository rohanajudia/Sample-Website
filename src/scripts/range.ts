/** Filters the product range by crop and by words. State lives in the address bar. */
const range = document.querySelector<HTMLElement>('[data-range]');

if (range) {
  const tools = range.querySelector<HTMLFormElement>('[data-tools]')!;
  const search = tools.elements.namedItem('q') as HTMLInputElement;
  const radios = [...tools.querySelectorAll<HTMLInputElement>('[name="crop"]')];
  const groups = [...range.querySelectorAll<HTMLElement>('[data-group]')];
  const none = range.querySelector<HTMLElement>('[data-none]')!;
  const count = range.querySelector<HTMLElement>('[data-count]')!;

  // "npk 19 19 19", "n.p.k. 19:19:19" and "191919" should all find the same pack.
  const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

  const apply = (announce: boolean) => {
    const crop = radios.find((r) => r.checked)?.value ?? 'all';
    const words = search.value.trim().split(/\s+/).map(squash).filter(Boolean);
    let total = 0;
    groups.forEach((group) => {
      const active = crop === 'all' || crop === group.dataset.group;
      let here = 0;
      group.querySelectorAll<HTMLElement>('[data-item]').forEach((item) => {
        const text = squash(item.dataset.text!);
        const match = active && words.every((word) => text.includes(word));
        item.hidden = !match;
        if (match) here += 1;
      });
      const rest = group.querySelector<HTMLElement>('[data-rest]')!;
      rest.hidden = !rest.querySelector('[data-item]:not([hidden])');
      group.hidden = here === 0;
      group.classList.toggle('is-filtered', words.length > 0);
      total += here;
    });
    none.hidden = total > 0;
    if (announce) {
      count.textContent = `${total} ${total === 1 ? 'product' : 'products'} shown`;
      const next = new URL(location.href);
      if (crop === 'all') next.searchParams.delete('crop');
      else next.searchParams.set('crop', crop);
      if (search.value.trim()) next.searchParams.set('q', search.value.trim());
      else next.searchParams.delete('q');
      history.replaceState(null, '', next);
    }
  };

  const fromAddress = () => {
    const query = new URLSearchParams(location.search);
    const wanted = query.get('crop');
    (radios.find((r) => r.value === wanted) ?? radios[0]!).checked = true;
    search.value = query.get('q') ?? '';
    apply(false);
  };

  tools.addEventListener('input', () => apply(true));
  tools.addEventListener('submit', (event) => event.preventDefault());
  range.querySelector('[data-reset]')!.addEventListener('click', () => {
    radios[0]!.checked = true;
    search.value = '';
    apply(true);
    search.focus();
  });
  fromAddress();
}

import { cleanMobile, emailError, isIndia, mobileError, toMessage, type Entry } from '../lib/enquiry';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

document.querySelectorAll<HTMLElement>('[data-enquiry]').forEach((root) => {
  const form = root.querySelector('form')!;
  const review = root.querySelector<HTMLElement>('[data-review]')!;
  const alert = root.querySelector<HTMLElement>('[data-alert]')!;
  const controls = () => [...form.querySelectorAll<Control>('[data-label]')].filter((c) => !c.disabled);
  const byName = (name: string) => form.querySelector<Control>(`[data-label][name="${name}"]:not(:disabled)`);
  const india = () => isIndia(byName('country')?.value ?? 'India');

  // Links such as /contact/?topic=private-label&product=Lizon fill the form in.
  const query = new URLSearchParams(location.search);
  const topic = byName('topic');
  const asked = query.get('topic');
  if (topic instanceof HTMLSelectElement && asked && [...topic.options].some((o) => o.value === asked)) topic.value = asked;
  const product = byName('product');
  if (product && query.get('product')) product.value = query.get('product')!.slice(0, 160);

  const problem = (control: Control): string => {
    const value = control.value.trim();
    if (control.name === 'mobile') return mobileError(value, india());
    if (control.name === 'email') return emailError(value);
    return control.required && !value ? control.dataset.missing! : '';
  };

  const check = (control: Control): boolean => {
    const text = problem(control);
    control.setAttribute('aria-invalid', String(Boolean(text)));
    document.getElementById(`${control.id}-error`)!.textContent = text;
    return !text;
  };

  const syncCountry = () => {
    const home = india();
    form.querySelectorAll<HTMLElement>('[data-when]').forEach((box) => {
      const active = (box.dataset.when === 'india') === home;
      box.hidden = !active;
      box.querySelectorAll<Control>('[data-label]').forEach((c) => (c.disabled = !active));
    });
    const mobile = byName('mobile');
    const hint = mobile && document.getElementById(`${mobile.id}-hint`);
    if (mobile && hint) {
      hint.textContent = home ? '10 digits, without +91.' : 'Country code first, digits only.';
      mobile.value = cleanMobile(mobile.value, home);
      if (mobile.hasAttribute('aria-invalid')) check(mobile);
    }
  };

  form.addEventListener('input', (event) => {
    const control = event.target as Control;
    if (control.name === 'mobile') {
      const cleaned = cleanMobile(control.value, india());
      if (cleaned !== control.value) control.value = cleaned;
    }
    if (control.getAttribute('aria-invalid') === 'true') check(control);
  });
  form.addEventListener('focusout', (event) => {
    const control = event.target as Control;
    if (control.dataset?.label && control.value.trim()) check(control);
  });
  byName('country')?.addEventListener('change', syncCountry);
  syncCountry();

  const entries = (): Entry[] =>
    controls().map((control) => {
      const shown = control instanceof HTMLSelectElement ? (control.value ? control.selectedOptions[0]!.text : '') : control.value.trim();
      const value = control.name === 'mobile' && shown ? (india() ? `+91 ${shown}` : `+${shown}`) : shown;
      return [control.dataset.label!, value];
    });

  const showReview = (list: Entry[], sent: boolean) => {
    const heading = root.dataset.heading!;
    const message = toMessage(heading, list);
    review.querySelector('[data-review-title]')!.textContent = sent ? 'Your enquiry has been sent' : 'Your enquiry is ready to send';
    review.querySelector('[data-review-text]')!.textContent = sent
      ? 'This is a copy of what you sent us.'
      : 'Nothing has been sent yet. Check the details, then choose how to send them.';
    review.querySelector<HTMLElement>('[data-channels]')!.hidden = sent;
    review.querySelector<HTMLElement>('[data-edit]')!.hidden = sent;
    review.querySelector('[data-summary]')!.replaceChildren(
      ...list.filter(([, value]) => value).map(([label, value]) => {
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = label;
        detail.textContent = value;
        row.append(term, detail);
        return row;
      }),
    );
    review.querySelector<HTMLAnchorElement>('[data-send="whatsapp"]')!.href =
      `https://wa.me/${root.dataset.whatsapp}?text=${encodeURIComponent(message)}`;
    review.querySelector<HTMLAnchorElement>('[data-send="email"]')!.href =
      `mailto:${root.dataset.email}?subject=${encodeURIComponent(heading)}&body=${encodeURIComponent(message.replace(/\n/g, '\r\n'))}`;
    const copy = review.querySelector<HTMLButtonElement>('[data-copy]')!;
    copy.textContent = 'Copy text';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(message);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Copying is blocked by your browser';
      }
    };
    form.hidden = true;
    review.hidden = false;
    review.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alert.textContent = '';
    if (form.querySelector<HTMLInputElement>('[name="website"]')!.value) return;
    const wrong = controls().filter((control) => !check(control));
    if (wrong.length) {
      alert.textContent = wrong.length === 1 ? 'One field needs your attention.' : `${wrong.length} fields need your attention.`;
      wrong[0]!.focus();
      return;
    }
    const list = entries();
    const endpoint = root.dataset.endpoint;
    if (!endpoint) {
      showReview(list, false);
      return;
    }
    const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ form: root.dataset.heading, fields: Object.fromEntries(list) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      showReview(list, true);
    } catch {
      // The enquiry is not lost: offer WhatsApp and email instead.
      showReview(list, false);
      review.querySelector('[data-review-text]')!.textContent =
        'We could not send this from the website. Your details are safe here, so please send them on WhatsApp or by email.';
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  review.querySelector('[data-edit]')!.addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
    form.querySelector<Control>('[data-label]:not(:disabled)')?.focus();
  });
});

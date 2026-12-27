/* Small helpers for building pages. */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);

export function element(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

/* A dialog with a Close link. Gives back the dialog, already open. */
export function dialog(html) {
  const box = element(
    `<dialog><div tabindex="-1" autofocus>${html}<button class="link" data-close>Close</button></div></dialog>`,
  );
  document.body.append(box);
  box.addEventListener('close', () => box.remove());
  box.addEventListener('click', (e) => (e.target === box || e.target.closest('[data-close]')) && box.close());
  box.showModal();
  return box;
}

/* A short message at the bottom of the screen. */
export function toast(message) {
  $('.toast')?.remove();
  const note = element('<p class="toast" role="status"></p>');
  note.textContent = message;
  ($('dialog') ?? document.body).append(note);
  setTimeout(() => note.remove(), 3500);
}

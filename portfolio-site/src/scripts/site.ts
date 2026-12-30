const items = document.querySelectorAll('.words, .rise');
const observer = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  target.classList.add('is-in');
  observer.unobserve(target);
}), { rootMargin: '0px 0px -8% 0px' });
items.forEach((item) => observer.observe(item));
// Only now hide what is still below the screen.
items.forEach((item) => item.getBoundingClientRect().top < innerHeight && item.classList.add('is-in'));
document.documentElement.classList.add('reveal-ready');

const menu = document.querySelector<HTMLDialogElement>('.menu')!;
document.querySelector('[data-menu-open]')!.addEventListener('click', () => menu.showModal());
menu.addEventListener('click', (event) => {
  if ((event.target as Element).closest('a, [data-menu-close]')) menu.close();
});

document.querySelector('[data-theme-toggle]')!.addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {
    // Private windows can refuse storage; the theme still changes for this page.
  }
});

// Filter buttons: data-filters names the list, and each item lists its categories in data-category.
document.querySelectorAll<HTMLElement>('[data-filters]').forEach((group) => {
  const list = document.getElementById(group.dataset.filters!)!;
  const count = document.querySelector(`[data-count="${list.id}"]`);
  group.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-filter]');
    if (!button) return;
    group.querySelectorAll('[data-filter]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    const filter = button.dataset.filter!;
    const entries = [...list.querySelectorAll<HTMLElement>('[data-category]')];
    // A list can name its own selection for "all"; otherwise "all" means everything.
    const chosen = filter === 'all' && !entries.some((entry) => entry.dataset.category!.split(' ').includes('all'));
    entries.forEach((entry) => {
      entry.hidden = !chosen && !entry.dataset.category!.split(' ').includes(filter);
      if (!entry.hidden) entry.classList.add('is-in');
    });
    if (count) count.textContent = `${entries.filter((entry) => !entry.hidden).length} photos`;
  });
});

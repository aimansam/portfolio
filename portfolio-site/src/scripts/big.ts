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

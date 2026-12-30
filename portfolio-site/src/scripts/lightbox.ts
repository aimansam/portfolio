const box = document.querySelector<HTMLDialogElement>('.lightbox')!;
const part = (name: string) => box.querySelector<HTMLElement>(`[data-${name}]`)!;
const stage = part('stage');
let links: HTMLAnchorElement[] = [];
let index = 0;

const show = (next: number) => {
  index = (next + links.length) % links.length;
  const link = links[index];
  const image = link.querySelector('img')!;
  const media = document.createElement(link.dataset.video === undefined ? 'img' : 'video');
  media.className = 'm-auto max-h-full max-w-full rounded-lg object-contain';
  media.src = link.href;
  if (media instanceof HTMLVideoElement) {
    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;
    media.poster = image.src;
    media.setAttribute('aria-label', image.alt);
  } else {
    media.alt = image.alt;
    // Diagrams are drawn for a light background. On a phone they keep a readable size and scroll sideways.
    if (link.href.endsWith('.svg')) media.className = 'm-auto max-h-full w-full max-w-[90rem] min-w-[52rem] rounded-lg bg-white object-contain p-4';
  }
  stage.replaceChildren(media);
  part('caption').textContent = link.dataset.caption ?? image.alt;
  part('position').textContent = links.length > 1 ? `${index + 1} / ${links.length}` : '';
  box.querySelectorAll<HTMLElement>('[data-step]').forEach((button) => button.classList.toggle('invisible', links.length < 2));
};

document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-lightbox]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  // Only what the current filter shows.
  links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]')].filter((item) => !item.closest('[hidden]'));
  show(links.indexOf(link));
  box.showModal();
});

box.addEventListener('click', (event) => {
  const target = event.target as Element;
  const step = target.closest<HTMLElement>('[data-step]');
  if (step) show(index + Number(step.dataset.step));
  else if (target === stage || target.closest('[data-close]')) box.close();
});
box.addEventListener('keydown', (event) => {
  if ((event.target as Element).tagName === 'VIDEO') return;
  if (event.key === 'ArrowLeft') show(index - 1);
  if (event.key === 'ArrowRight') show(index + 1);
});
// Stops a playing video, and gives the focus back to the picture that was open last.
box.addEventListener('close', () => {
  stage.replaceChildren();
  links[index]?.focus();
});

let startX = 0;
stage.addEventListener('touchstart', (event) => { startX = event.touches[0].clientX; }, { passive: true });
stage.addEventListener('touchend', (event) => {
  if (stage.scrollWidth > stage.clientWidth) return;
  const moved = event.changedTouches[0].clientX - startX;
  if (Math.abs(moved) > 60 && links.length > 1) show(index + (moved < 0 ? 1 : -1));
});

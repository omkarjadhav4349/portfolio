const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const INTERVAL = 5000;

// Theme preview: ?theme=naruto or the theme buttons switch the palette.
const root = document.documentElement;
const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];
const applyTheme = name => {
  root.dataset.theme = name;
  themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === name)));
};
const wanted = new URLSearchParams(location.search).get('theme');
if (wanted && themeButtons.some(button => button.dataset.themeChoice === wanted)) applyTheme(wanted);
themeButtons.forEach(button => button.addEventListener('click', () => applyTheme(button.dataset.themeChoice)));

// Screenshot carousel: crossfade + slow drift, paused when hidden, hovered or on request.
for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const slides = [...gallery.querySelectorAll('.slide')];
  const dots = [...gallery.querySelectorAll('[data-dot]')];
  const toggle = gallery.querySelector('[data-toggle]');
  let index = 0, timer = null, visible = false, hovering = false, userPaused = reduceMotion.matches;

  const show = next => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const sync = () => {
    stop();
    if (!userPaused && visible && !hovering && !document.hidden) timer = setInterval(() => show(index + 1), INTERVAL);
  };
  const label = () => {
    toggle.textContent = userPaused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-pressed', String(userPaused));
    toggle.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
  };

  gallery.querySelector('[data-prev]').addEventListener('click', () => { show(index - 1); sync(); });
  gallery.querySelector('[data-next]').addEventListener('click', () => { show(index + 1); sync(); });
  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); sync(); }));
  toggle.addEventListener('click', () => { userPaused = !userPaused; label(); sync(); });
  gallery.addEventListener('pointerenter', () => { hovering = true; sync(); });
  gallery.addEventListener('pointerleave', () => { hovering = false; sync(); });
  gallery.addEventListener('focusin', () => { hovering = true; sync(); });
  gallery.addEventListener('focusout', () => { hovering = false; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .35 }).observe(gallery);
  label();
}

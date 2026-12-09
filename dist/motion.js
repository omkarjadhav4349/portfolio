const motion = matchMedia('(prefers-reduced-motion: reduce)');

if (!motion.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
  const hero = document.querySelector('.hero');
  const elements = [...hero.children];
  elements.forEach((element, index) => {
    element.animate(
      [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 700, delay: index * 90, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.2,1)' }
    );
  });

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motion.matches) continue;
      target.animate(
        [{ opacity: .5, transform: 'translateY(26px) scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 650, easing: 'cubic-bezier(.2,.75,.2,1)' }
      );
    }
  }, { threshold: .12 });

  document.querySelectorAll('.card, .skill-grid article, .detail').forEach(element => {
    if (element.getBoundingClientRect().top >= innerHeight) observer.observe(element);
  });
}

const dot = document.querySelector('.dot-mascot');
if (dot && Element.prototype.animate) {
  let sleepTimer;
  let wakeAnimation;
  const wake = () => {
    if (motion.matches) return;
    wakeAnimation?.cancel();
    wakeAnimation = dot.animate(
      [{ translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }],
      { duration: 540, easing: 'ease-in-out' }
    );
  };
  const resetSleep = () => {
    clearTimeout(sleepTimer);
    const wasAsleep = dot.hasAttribute('data-asleep');
    dot.removeAttribute('data-asleep');
    if (motion.matches) {
      wakeAnimation?.cancel();
      return;
    }
    if (wasAsleep) wake();
    sleepTimer = setTimeout(() => { dot.setAttribute('data-asleep', ''); }, 30000);
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      wake();
    }, { threshold: .7 });
    observer.observe(dot);
  }
  for (const event of ['pointermove', 'pointerdown', 'keydown', 'scroll']) {
    window.addEventListener(event, resetSleep, { passive: true });
  }
  const guide = dot.closest('details');
  guide.addEventListener('toggle', () => {
    if (guide.open) wake();
  });
  guide.querySelector('.dot-panel').addEventListener('click', event => {
    if (!event.target.closest('a')) return;
    guide.open = false;
  });
  motion.addEventListener('change', resetSleep);
  resetSleep();
}

const portrait = document.querySelector('.hero-portrait');
if (portrait && Element.prototype.animate) {
  const photo = portrait.querySelector('img');
  const badge = portrait.querySelector('.hero-portrait-badge');
  let photoAnimation;
  let badgeAnimation;

  const animatePortrait = () => {
    if (motion.matches) return;
    photoAnimation?.cancel();
    badgeAnimation?.cancel();
    const timing = { duration: 750, easing: 'cubic-bezier(.2,.75,.2,1)' };
    photoAnimation = photo.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.04)', offset: .45 },
      { transform: 'scale(1)' },
    ], timing);
    badgeAnimation = badge.animate([
      { bottom: '4%', transform: 'rotate(0)' },
      { bottom: '76%', transform: 'rotate(-12deg)', offset: .58 },
      { bottom: '4%', transform: 'rotate(0)' },
    ], timing);
  };

  portrait.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') animatePortrait();
  });
  portrait.addEventListener('click', animatePortrait);
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    photoAnimation?.cancel();
    badgeAnimation?.cancel();
  });
}

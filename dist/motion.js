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

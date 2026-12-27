/* Fait apparaître les cartes au défilement. Ce qui est déjà à l'écran au chargement n'est jamais masqué. */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const cibles = [...document.querySelectorAll('.bande .titre,.carte,.tp,.outils li,.galerie li,.deux>*,.contact>*,.module .titre')]
    .filter(el => el.getBoundingClientRect().top > innerHeight);
  const vue = new IntersectionObserver(entrees => {
    let rang = 0;
    for (const { isIntersecting, target } of entrees) {
      if (!isIntersecting) continue;
      vue.unobserve(target);
      target.classList.remove('cache');
      target.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
        { duration: 550, delay: Math.min(rang++, 7) * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }
  }, { rootMargin: '0px 0px -40px' });
  cibles.forEach(el => { el.classList.add('cache'); vue.observe(el); });
  // Au clavier ou à l'impression, rien ne doit rester masqué.
  const tout = () => cibles.forEach(el => el.classList.remove('cache'));
  addEventListener('beforeprint', tout);
  document.addEventListener('focusin', e => e.target.closest('.cache')?.classList.remove('cache'));
}

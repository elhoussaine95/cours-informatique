/* Texte écrit lettre par lettre. Le texte complet reste dans la page si l'animation est désactivée. */
{
  const t = document.getElementById('text'), texte = t.textContent;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    t.setAttribute('aria-label', texte); t.classList.add('ecrit');
    let i = 0;
    const ecrire = () => { t.textContent = texte.slice(0, ++i); if (i < texte.length) setTimeout(ecrire, 60); else t.classList.remove('ecrit'); };
    ecrire();
  }
}

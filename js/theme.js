/* Chargé avant l'affichage pour éviter un flash de la mauvaise couleur. */
{
  const racine = document.documentElement;
  try { const t = localStorage.getItem('theme'); if (t) racine.dataset.theme = t; } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    const bouton = document.getElementById('theme'), menu = document.getElementById('menu'), nav = document.getElementById('nav');
    const sombre = () => racine.dataset.theme ? racine.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const nommer = () => { bouton.setAttribute('aria-label', sombre() ? 'Passer en mode clair' : 'Passer en mode sombre'); };
    bouton.addEventListener('click', () => {
      racine.dataset.theme = sombre() ? 'light' : 'dark';
      try { localStorage.setItem('theme', racine.dataset.theme); } catch {}
      nommer();
    });
    nommer();
    const ouvrir = o => { nav.classList.toggle('ouvert', o); menu.setAttribute('aria-expanded', o); };
    menu.addEventListener('click', () => ouvrir(!nav.classList.contains('ouvert')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('ouvert')) { ouvrir(false); menu.focus(); } });
  });
}

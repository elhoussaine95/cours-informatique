{
  const $ = id => document.getElementById(id), liens = [...document.querySelectorAll('#galerie a')];
  let i = 0, x0 = 0;
  const montrer = n => {
    i = (n + liens.length) % liens.length;
    const titre = liens[i].firstElementChild.alt;
    $('grand').src = liens[i].href; $('grand').alt = titre;
    $('legende').textContent = `${titre} (${i + 1} sur ${liens.length})`;
  };
  liens.forEach((a, n) => a.addEventListener('click', e => { e.preventDefault(); montrer(n); $('vue').showModal(); }));
  $('avant').addEventListener('click', () => montrer(i - 1));
  $('apres').addEventListener('click', () => montrer(i + 1));
  $('fermer').addEventListener('click', () => $('vue').close());
  $('vue').addEventListener('click', e => { if (e.target === $('vue')) $('vue').close(); });
  $('vue').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') montrer(i - 1); if (e.key === 'ArrowRight') montrer(i + 1); });
  $('vue').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  $('vue').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) montrer(i + (d < 0 ? 1 : -1)); });
}

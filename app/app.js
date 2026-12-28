/* Onglets, liste des cours, installation. Le dépôt utilise le même code que le site (js/depot.js). */
{
  const $ = id => document.getElementById(id);
  const e = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
  // Si l'enseignant a déjà numéroté ses lignes, on n'ajoute pas de seconds numéros.
  const consignes = l => l.some(c => /^(\d+\s*[.):-]|exercice\b)/i.test(c))
    ? `<ul class="consignes">${l.map(c => `<li${/^exercice\b/i.test(c) ? ' class="partie"' : ''}>${e(c)}</li>`).join('')}</ul>`
    : `<ol>${l.map(c => `<li>${e(c)}</li>`).join('')}</ol>`;
  const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const dehors = 'target="_blank" rel="noopener"';
  const limite = a => a.limite ? `Avant la fin du ${new Date(a.limite).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Casablanca' })}` : 'Sans date limite';

  // Une seule demande d'état pour les deux onglets.
  const demander = Depot.etat; let etat;
  Depot.etat = () => etat ||= demander();

  /* Onglets : l'adresse change, donc le bouton Retour d'Android fonctionne. */
  const hauteurs = {}; let onglet = '';
  const changer = () => {
    const n = location.hash === '#depot' ? 'depot' : 'cours';
    if (n === onglet) return;
    if (onglet) hauteurs[onglet] = scrollY;
    onglet = n;
    for (const x of ['cours', 'depot']) { $('vue-' + x).hidden = x !== n; x === n ? $('o-' + x).setAttribute('aria-current', 'page') : $('o-' + x).removeAttribute('aria-current'); }
    scrollTo(0, hauteurs[n] || 0);
  };
  addEventListener('hashchange', changer); changer();

  /* Cours */
  const lecon = (l, i) => `<article class="lec"><p>Leçon ${i + 1}${l.pages ? `, ${l.pages} pages` : ''}</p><h3>${e(l.titre)}</h3><nav aria-label="${e(l.titre)}">${l.cours
    ? `<a href="https://drive.google.com/file/d/${e(l.cours)}/view" ${dehors}>${ico('lire')}Lire</a><a href="https://drive.google.com/uc?export=download&id=${e(l.cours)}" ${dehors}>${ico('bas')}Télécharger</a>${l.exercices ? `<a href="https://drive.google.com/file/d/${e(l.exercices)}/view" ${dehors}>${ico('exo')}Exercices</a>` : ''}`
    : '<span>Bientôt disponible</span>'}</nav></article>`;
  const travail = a => `<article class="trav"><div class="haut"><h3>${e(a.titre)}</h3><span class="etat${a.ouvert ? ' ouvert' : ''}">${a.ouvert ? 'Ouvert' : 'Fermé'}</span></div><p>${e(a.classes.join(', '))}. ${limite(a)}</p>
    ${a.consignes.length ? `<details><summary>Consignes</summary>${consignes(a.consignes)}</details>` : ''}
    ${a.ouvert ? `<a class="bouton" href="#depot" data-travail="${e(a.id)}">${ico('envoi')}Déposer un travail</a>` : `<button class="bouton" type="button" disabled>${ico('envoi')}Déposer un travail</button><p>Le dépôt des travaux est actuellement fermé.</p>`}</article>`;
  $('annonce').textContent = COURS.annonce || '';
  $('modules').innerHTML = COURS.modules.map((m, i) => `<details class="mod" id="mod-${i + 1}"${i ? '' : ' open'}><summary><img src="../images/web/dessin-${['1-2', '2-2', '3-1', '4-1'][i] || 'cours'}.svg" alt="" width="240" height="160"><span><small>Module ${i + 1}</small><b>${e(m.titre)}</b></span>${ico('droite')}</summary>
    <div>${m.lecons.map(lecon).join('')}<div id="trav-${i + 1}"></div></div></details>`).join('');
  if (Depot.installe) Depot.etat().then(d => {
    COURS.modules.forEach((_, i) => { $(`trav-${i + 1}`).innerHTML = d.activites.filter(a => a.module === i + 1).map(travail).join(''); });
    const l = d.activites.filter(a => a.ouvert);
    if (l.length) $('a-rendre').innerHTML = `<h2>À rendre</h2>${l.map(a => `<a href="#depot" data-travail="${e(a.id)}"><span><b>${e(a.titre)}</b><small>${e(a.classes.join(', '))}. ${limite(a)}</small></span><em>Déposer</em></a>`).join('')}`;
  }).catch(() => {});
  document.addEventListener('click', ev => { const a = ev.target.closest('[data-travail]'); if (a) dispatchEvent(new CustomEvent('travail-choisi', { detail: a.dataset.travail })); });

  /* Mode sombre */
  $('theme').addEventListener('click', () => {
    const r = document.documentElement, sombre = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = sombre ? 'light' : 'dark';
    try { localStorage.setItem('theme', r.dataset.theme); } catch {}
  });

  /* Connexion et installation */
  const reseau = () => { $('hors-ligne').hidden = navigator.onLine; };
  addEventListener('online', reseau); addEventListener('offline', reseau); reseau();
  let invite;
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); invite = ev; $('installer').hidden = false; });
  addEventListener('appinstalled', () => { $('installer').hidden = true; });
  $('installer').addEventListener('click', async () => { if (!invite) return; invite.prompt(); await invite.userChoice; invite = null; $('installer').hidden = true; });
  $('aide-ios').hidden = !/iPhone|iPad/.test(navigator.userAgent) || !!navigator.standalone;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  // Une application reste ouverte longtemps : au retour après 10 minutes, on relit l'état, sauf pendant un dépôt.
  let quitte = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) quitte = Date.now();
    else if (quitte && Date.now() - quitte > 600000 && navigator.onLine && !Depot.occupe?.()) location.reload();
  });
}

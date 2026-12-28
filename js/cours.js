/* Affiche les modules (data/cours.js), puis l'état des dépôts donné par le service. */
{
  const $ = id => document.getElementById(id);
  const e = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
  // Si l'enseignant a déjà numéroté ses lignes, on n'ajoute pas de seconds numéros.
  const consignes = l => l.some(c => /^(\d+\s*[.):-]|exercice\b)/i.test(c))
    ? `<ul class="consignes">${l.map(c => `<li${/^exercice\b/i.test(c) ? ' class="partie"' : ''}>${e(c)}</li>`).join('')}</ul>`
    : `<ol>${l.map(c => `<li>${e(c)}</li>`).join('')}</ol>`;
  const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const FERME = 'Le dépôt des travaux est actuellement fermé.', dehors = 'target="_blank" rel="noopener"';
  const voir = id => `href="https://drive.google.com/file/d/${e(id)}/view" ${dehors}`;
  const telecharger = id => `href="https://drive.google.com/uc?export=download&id=${e(id)}" ${dehors}`;
  const limite = a => a.limite ? `À rendre avant la fin du ${new Date(a.limite).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Casablanca' })}` : 'Sans date limite';

  const lecon = (l, i, m) => `<li class="carte"><img src="images/web/dessin-${m + 1}-${i + 1}.svg" alt="" width="240" height="160" loading="lazy" onerror="this.src='images/web/dessin-cours.svg';this.onerror=null">
    <p class="num">Leçon ${i + 1}${l.pages ? `, ${l.pages} pages` : ''}</p><h3>${e(l.titre)}</h3>
    ${l.cours ? `<a class="bouton" ${voir(l.cours)} aria-label="Consulter : ${e(l.titre)}">${ico('lire')}Consulter</a>
    <div class="liens"><a ${telecharger(l.cours)} aria-label="Télécharger : ${e(l.titre)}">${ico('bas')}Télécharger</a>${l.exercices ? `<a ${voir(l.exercices)} aria-label="Exercices : ${e(l.titre)}">${ico('exo')}Exercices</a>` : `<span>${ico('exo')}Exercices bientôt</span>`}</div>`
      : '<button class="bouton" type="button" disabled>Bientôt disponible</button>'}</li>`;

  const tp = a => `<section class="tp" id="${e(a.id)}"><div class="haut"><h4>${e(a.titre)}</h4><span class="etat${a.ouvert ? ' ouvert' : ''}">${a.ouvert ? 'Ouvert' : 'Fermé'}</span></div>
    <p>${e(a.classes.join(', '))}</p><p>${limite(a)}</p>
    ${a.consignes.length ? `<details><summary>Consignes</summary>${consignes(a.consignes)}</details>` : ''}
    ${a.ouvert ? `<a class="bouton" href="depot.html?activite=${encodeURIComponent(a.id)}">${ico('envoi')}Déposer un travail</a>` : `<button class="bouton" type="button" disabled>${ico('envoi')}Déposer un travail</button><p>${FERME}</p>`}</section>`;

  $('annonce').innerHTML = COURS.annonce ? `<b>Annonce.</b> ${e(COURS.annonce)}` : '';
  $('sommaire').innerHTML = COURS.modules.map((m, i) => `<a href="#module-${i + 1}">${e(m.titre)}</a>`).join('');
  $('modules').innerHTML = COURS.modules.map((m, i) => `<section class="module large" id="module-${i + 1}"><header class="titre"><p>Module ${i + 1}</p><h2>${e(m.titre)}</h2></header>
    <ul class="cartes">${m.lecons.map((l, j) => lecon(l, j, i)).join('')}</ul><div class="tps" id="tps-${i + 1}" hidden></div></section>`).join('');

  const fermer = texte => { $('rendre').innerHTML = `<span>${texte}</span><button class="bouton" type="button" disabled>${ico('envoi')}Déposer un travail</button>`; };
  const aller = () => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); };
  aller();
  if (!Depot.installe) fermer(FERME);
  else {
    $('rendre').innerHTML = '<span>Vérification des travaux ouverts…</span>';
    Depot.etat().then(d => {
      COURS.modules.forEach((_, i) => {
        const l = d.activites.filter(a => a.module === i + 1);
        if (l.length) { const z = $(`tps-${i + 1}`); z.hidden = false; z.innerHTML = `<h3>Travaux pratiques</h3><div>${l.map(tp).join('')}</div>`; }
      });
      const ouverts = d.activites.filter(a => a.ouvert);
      if (ouverts.length) $('rendre').innerHTML = ouverts.map(a => `<a href="#${e(a.id)}"><b>${e(a.titre)}</b><span>${e(a.classes.join(', '))}. ${limite(a)}</span></a>`).join('');
      else fermer(d.ouvert ? 'Aucun travail à rendre pour le moment.' : FERME);
      if (/^#act-/.test(location.hash)) aller();
    }).catch(() => fermer('Le service de dépôt ne répond pas. Les cours restent disponibles.'));
  }
}

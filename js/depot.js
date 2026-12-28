/* Page de dépôt. La session reste seulement en mémoire : sur un ordinateur partagé, elle disparaît avec la page. */
{
  const $ = id => document.getElementById(id);
  const e = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
  const FERME = 'Le dépôt des travaux est actuellement fermé.';
  let voulue = new URLSearchParams(location.search).get('activite');
  const limite = a => a.limite ? `Avant la fin du ${new Date(a.limite).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Casablanca' })}` : 'Sans date limite';
  const poids = o => o < 1048576 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1).replace('.', ',')} Mo`;
  let session = null, fichier = null, cle = '', enCours = false;

  const montrer = id => {
    ['attente', 'ferme', 'identite', 'travail', 'recu'].forEach(x => { $(x).hidden = x !== id; });
    const n = { identite: 1, travail: 2, recu: 3 }[id] || 0;
    $('etapes').hidden = !n;
    [...$('etapes').children].forEach((li, i) => { li.className = i + 1 < n ? 'fait' : ''; i + 1 === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    $(id).querySelector('h2')?.focus();
  };
  const erreur = (id, t) => { $(id).textContent = t; $(id).hidden = !t; };
  const ferme = t => { $('ferme-texte').textContent = t; montrer('ferme'); };

  function sortir() { session = null; fichier = null; $('form-identite').reset(); $('form-travail').reset(); $('nom-fichier').textContent = ''; montrer('identite'); $('code').focus(); }

  function choisirFichier() {
    fichier = $('fichier').files[0] || null; cle = crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now();
    erreur('erreur-travail', ''); $('nom-fichier').textContent = fichier ? `${fichier.name} (${poids(fichier.size)})` : '';
    if (!fichier) return;
    const ext = fichier.name.split('.').pop().toLowerCase().replace('jpeg', 'jpg');
    if (!session.formats.includes(ext)) erreur('erreur-travail', `Ce format n'est pas accepté. Formats possibles : ${session.formats.join(', ').toUpperCase()}.`);
    else if (fichier.size > session.tailleMaxMo * 1048576) erreur('erreur-travail', `Le fichier dépasse ${session.tailleMaxMo} Mo. Réduisez-le avant de l'envoyer.`);
    if (!$('erreur-travail').hidden) fichier = null;
    $('envoyer').disabled = !fichier;
  }

  function afficherActivites() {
    const l = session.activites;
    $('bonjour').textContent = `${session.code}, classe ${session.classe}`;
    $('activites').innerHTML = l.map(a => {
      const plein = a.depots.length >= session.versionsMax, bloque = !a.ouvert || plein;
      const deja = a.depots.length ? `<small class="deja">Déjà déposé : ${e(a.depots[a.depots.length - 1].fichier)}, le ${e(a.depots[a.depots.length - 1].date)}</small>` : '';
      return `<label class="choix"><input type="radio" name="activite" id="choix-${e(a.id)}" value="${e(a.id)}"${bloque ? ' disabled' : ''}${!bloque && a.id === voulue ? ' checked' : ''}><span><b>${e(a.titre)}</b><small>${e(a.matiere)}. ${a.ouvert ? limite(a) : 'Fermé'}${plein ? '. Nombre maximal de versions atteint' : ''}</small>${deja}</span></label>`;
    }).join('') || '<p>Aucun travail n\'est proposé à votre classe pour le moment.</p>';
    const libres = $('activites').querySelectorAll('input:not(:disabled)');
    if (libres.length === 1) libres[0].checked = true;
    $('zone-fichier').hidden = $('envoyer').hidden = !libres.length;
    $('aide-fichier').textContent = `${session.formats.join(', ').toUpperCase()}. ${session.tailleMaxMo} Mo au maximum.`;
    $('fichier').accept = session.formats.map(f => '.' + f).join(',') + ',.jpeg';
    $('envoyer').disabled = true;
  }

  $('form-identite').addEventListener('submit', async ev => {
    ev.preventDefault(); erreur('erreur-identite', '');
    const b = $('valider'); b.disabled = true; b.textContent = 'Vérification…';
    try { session = await Depot.connexion($('code').value.trim(), $('secret').value.trim()); $('secret').value = ''; afficherActivites(); montrer('travail'); }
    catch (err) { erreur('erreur-identite', err.message); $('secret').select(); }
    b.disabled = false; b.textContent = 'Continuer';
  });
  $('fichier').addEventListener('change', choisirFichier);
  $('form-travail').addEventListener('submit', async ev => {
    ev.preventDefault();
    const activite = document.querySelector('[name=activite]:checked')?.value;
    if (!activite) return erreur('erreur-travail', 'Choisissez le travail à rendre.');
    if (!fichier || enCours) return;
    enCours = true; erreur('erreur-travail', ''); $('champs').disabled = true; $('progression').hidden = false;
    const progres = p => { $('barre').value = Math.round(p * 100); $('pourcent').textContent = Math.round(p * 100) + ' %'; };
    progres(0);
    try {
      const r = await Depot.envoyer({ jeton: session.jeton, activite, fichier, cle: cle + activite.slice(-8), progres, message: t => { $('message').textContent = t; } });
      $('r-travail').textContent = r.travail; $('r-fichier').textContent = r.fichier; $('r-date').textContent = r.date; $('r-numero').textContent = r.recu;
      $('form-travail').reset(); $('nom-fichier').textContent = ''; fichier = null;
      montrer('recu');
    } catch (err) {
      erreur('erreur-travail', err.message);
      if (/session/i.test(err.message)) { sortir(); erreur('erreur-identite', err.message); }
    }
    enCours = false; $('champs').disabled = false; $('progression').hidden = true;
  });
  // L'application mobile indique ainsi le travail choisi dans l'onglet Cours.
  addEventListener('travail-choisi', ev => { voulue = ev.detail; if (session && !enCours && !fichier) { afficherActivites(); montrer('travail'); } });
  document.querySelectorAll('.sortir').forEach(b => b.addEventListener('click', sortir));
  Depot.occupe = () => enCours || !!session;
  addEventListener('beforeunload', ev => { if (enCours) ev.preventDefault(); });

  if (!Depot.installe) ferme(FERME);
  else Depot.etat().then(d => d.ouvert ? montrer('identite') : ferme(FERME)).catch(() => ferme('Le service de dépôt ne répond pas. Réessayez dans quelques minutes.'));
}

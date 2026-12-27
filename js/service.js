/* Dialogue avec le service de dépôt et envoi des fichiers, avec reprise après coupure. */
window.Depot = (() => {
  const MORCEAU = 1024 * 1024; // Drive exige un multiple de 256 Ko
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const enLigne = () => navigator.onLine ? Promise.resolve() : new Promise(r => addEventListener('online', r, { once: true }));

  async function demander(options, essais = 5) {
    for (let n = 1; ; n++) {
      let r;
      try {
        await enLigne();
        const rep = await fetch(window.ADRESSE_SERVICE, { ...options, signal: AbortSignal.timeout?.(90000) });
        r = JSON.parse(await rep.text());
      } catch { r = { ok: false, reessayer: true, erreur: 'La connexion est trop faible. Vérifiez votre réseau, puis réessayez.' }; }
      if (r.ok) return r.resultat;
      if (!r.reessayer || n >= essais) throw new Error(r.erreur);
      await attendre(1000 * 2 ** (n - 1) + Math.random() * 1500);
    }
  }
  // text/plain évite une vérification préalable à laquelle Apps Script ne sait pas répondre.
  const appel = (action, d) => demander({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...d }) });

  const base64 = b => new Promise((oui, non) => { const l = new FileReader(); l.onload = () => oui(l.result.split(',')[1]); l.onerror = () => non(new Error('Ce fichier ne peut pas être lu.')); l.readAsDataURL(b); });

  function versDrive(uri, fichier, debut, progres) {
    return new Promise((oui, non) => {
      const fin = Math.min(debut + MORCEAU, fichier.size), x = new XMLHttpRequest();
      x.open('PUT', uri); x.timeout = 180000;
      x.setRequestHeader('Content-Range', `bytes ${debut}-${fin - 1}/${fichier.size}`);
      x.upload.onprogress = e => progres((debut + e.loaded) / fichier.size);
      x.onload = () => {
        if (x.status === 200 || x.status === 201) return oui(fichier.size);
        const m = /-(\d+)$/.exec(x.getResponseHeader('Range') || '');
        x.status === 308 && m ? oui(+m[1] + 1) : non(new Error('drive ' + x.status));
      };
      x.onerror = x.ontimeout = () => non(new Error('réseau'));
      x.send(fichier.slice(debut, fin));
    });
  }

  async function envoyer({ jeton, activite, fichier, cle, progres, message }) {
    message('Préparation de l\'envoi…');
    const { depot, uri } = await appel('preparer', { jeton, activite, cle, nom: fichier.name, taille: fichier.size, origine: location.origin });
    const avancement = () => appel('avancement', { jeton, depot });
    let pos = 0, echecs = 0, secours = false;
    message('Envoi du fichier…');
    while (pos < fichier.size) {
      try {
        const avant = pos;
        if (secours) pos = (await appel('morceau', { jeton, depot, debut: pos, donnees: await base64(fichier.slice(pos, pos + MORCEAU)) })).recus;
        else pos = await versDrive(uri, fichier, pos, progres);
        if (pos <= avant) throw new Error('sans progrès');
        echecs = 0; progres(pos / fichier.size); message('Envoi du fichier…');
      } catch (e) {
        if (++echecs > 6) throw new Error('L\'envoi n\'a pas pu aboutir. Vérifiez votre connexion, puis réessayez.');
        message('Connexion interrompue. Reprise en cours…');
        await attendre(1000 * Math.min(echecs, 5)); await enLigne();
        pos = (await avancement()).recus;
        if (echecs >= 3) secours = true; // Drive injoignable directement : on passe par le service
      }
    }
    progres(1); message('Vérification du fichier…');
    return appel('terminer', { jeton, depot });
  }

  return { installe: !!window.ADRESSE_SERVICE, etat: () => demander({}, 2), connexion: (code, secret) => appel('connexion', { code, secret }), envoyer };
})();

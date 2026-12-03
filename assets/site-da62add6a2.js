(function(){var e=document.querySelector('.entete'),b=document.querySelector('.m-menu');if(!e||!b)return;
b.addEventListener('click',function(){var o=e.classList.toggle('ouvert');b.setAttribute('aria-expanded',o?'true':'false');b.firstChild.textContent=o?'Fermer ':'Menu ';});
Array.prototype.forEach.call(document.querySelectorAll('.m-panneau a'),function(a){a.addEventListener('click',function(){e.classList.remove('ouvert');b.setAttribute('aria-expanded','false');b.firstChild.textContent='Menu ';});});})();

(function () {
  // Origine du visiteur (QR code, Google, site d'un partenaire…), jointe à la demande de rappel.
  // Rien n'est enregistré sur le téléphone ou l'ordinateur du visiteur (ni cookie, ni stockage).
  var params = new URLSearchParams(location.search);
  var origine = 'Accès direct';
  if (params.get('utm_source')) {
    origine = (params.get('utm_medium') === 'qrcode' ? 'QR code : ' : 'Campagne : ') + params.get('utm_source');
  } else if (document.referrer) {
    try {
      var h = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (h && h !== location.hostname.replace(/^www\./, '')) origine = 'Lien depuis ' + h;
    } catch (e) {}
  }
  // Adresse propre (sans les paramètres de suivi) pour les favoris et les partages
  if (params.get('utm_source') && history.replaceState) {
    history.replaceState(null, '', location.pathname + location.hash);
  }

  // Téléphone : « Voir le détail » / « Lire la suite » (le texte reste dans la page pour Google)
  Array.prototype.forEach.call(document.querySelectorAll('.voir-plus'), function (b) {
    b.addEventListener('click', function () {
      var cible = document.getElementById(b.getAttribute('aria-controls'));
      var ouvert = cible.classList.toggle('ouvert');
      b.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      b.firstChild.textContent = ouvert ? b.getAttribute('data-moins') : b.getAttribute('data-plus');
      if (!ouvert) b.scrollIntoView({ block: 'center' });
    });
  });
  // Téléphone : FAQ entièrement repliée au départ
  if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('#faq details[open]'), function (d) { d.removeAttribute('open'); });
  }

  // Bouton WhatsApp : apparaît une fois le haut de page dépassé (il ne cache pas le bouton principal)
  var wa = document.querySelector('.wa-flottant');
  if (wa) {
    var majWa = function () { wa.classList.toggle('visible', window.scrollY > 520); };
    window.addEventListener('scroll', majWa, { passive: true });
    majWa();
  }

  var form = document.getElementById('formulaire');
  if (!form) return;
  document.getElementById('v-origine').value = origine;

  var etat = document.getElementById('v-etat');
  var bouton = document.getElementById('v-envoyer');
  var debut = Date.now();
  form.addEventListener('submit', function () {
    document.getElementById('v-jeton').value = String(Math.round((Date.now() - debut) / 1000));
  });
  if (!window.fetch || !window.FormData) return; // envoi classique sans script

  // Vérification invisible « je ne suis pas un robot » : le navigateur résout un petit calcul envoyé par
  // notre serveur (aucun service extérieur, aucun cookie). Il démarre dès qu'on commence à remplir le formulaire.
  var preuve = null;
  function hex(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    return s;
  }
  function resoudre() {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    var enc = new TextEncoder();
    return fetch('/contact.php?defi', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var n = 0;
        function lot() {
          var essais = [];
          for (var i = 0; i < 400 && n + i <= d.max; i++) essais.push(crypto.subtle.digest('SHA-256', enc.encode(d.sel + (n + i))));
          return Promise.all(essais).then(function (h) {
            for (var j = 0; j < h.length; j++) {
              if (hex(h[j]) === d.defi) return btoa(JSON.stringify({ sel: d.sel, defi: d.defi, signature: d.signature, n: n + j }));
            }
            n += h.length;
            return n > d.max ? '' : lot();
          });
        }
        return lot();
      })
      .catch(function () { return ''; });
  }
  function preparer() { if (!preuve) preuve = resoudre(); return preuve; }
  form.addEventListener('focusin', preparer);

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    bouton.disabled = true;
    etat.textContent = 'Envoi en cours…';
    preparer().then(function (p) {
      preuve = null; // un défi ne sert qu'une fois : le prochain envoi en demandera un nouveau
      var donnees = new FormData(form);
      donnees.set('preuve', p);
      return fetch(form.action, { method: 'POST', body: donnees, headers: { 'Accept': 'application/json' } });
    })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (res) {
        if (res && res.ok) {
          var prenom = (document.getElementById('v-nom').value || '').trim();
          form.innerHTML =
            '<div class="form-ok" role="status">' +
            '<h3 style="margin:0;font-family:\'Libre Baskerville\',Georgia,serif;font-size:24px;font-weight:400;color:#1C3C30">Merci' + (prenom ? ', ' + prenom.replace(/[<>&"]/g, '') : '') + ' !</h3>' +
            '<p style="margin:0;color:#2E4A3F">Votre demande est bien arrivée chez notre service commercial. Un interlocuteur vous rappelle pour faire le point sur vos besoins.</p>' +
            '<p style="margin:0;color:#2E4A3F">Un e-mail de confirmation vient de vous être envoyé. Pensez à regarder dans les indésirables si vous ne le voyez pas.</p>' +
            '<p style="margin:0;color:#2E4A3F">Besoin d\'une réponse rapide ? Appelez le <a href="tel:+33647907021" style="color:#1C3C30;font-weight:600">06 47 90 70 21</a>, du lundi au vendredi de 8 h à 16 h.</p>' +
            '</div>';
          form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          bouton.disabled = false;
          etat.textContent = (res && res.message) ? res.message : 'L\'envoi n\'a pas abouti. Réessayez, ou appelez-nous au 06 47 90 70 21.';
        }
      })
      .catch(function () {
        bouton.disabled = false;
        etat.textContent = 'L\'envoi n\'a pas abouti (connexion interrompue). Réessayez, ou appelez-nous au 06 47 90 70 21.';
      });
  });
})();

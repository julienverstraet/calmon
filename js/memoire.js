/* memoire.js — ce que l'application garde, et où.

   Trois choses, et rien d'autre : le profil sensoriel, le dernier jouet
   utilisé, le thème. Aucun historique d'usage, aucune humeur, aucune
   statistique — ce n'est pas un outil clinique et il ne mesure rien.

   Tout est dans localStorage, sur l'appareil. Rien ne part ailleurs : pas de
   compte, pas de serveur, pas de synchronisation. Une clé par sujet, toutes
   préfixées « calmon. », comme Time'On préfixe les siennes « timeon. ».

   localStorage peut être refusé (navigation privée stricte, cookies tiers
   bloqués, quota atteint). Chaque accès est donc protégé : l'application
   continue de fonctionner, elle oublie simplement d'une visite à l'autre.
   Mieux vaut un jouet qui marche sans mémoire qu'une page blanche. */
(function (global) {
  'use strict';

  var PREFIXE = 'calmon.';

  function lire(cle, defaut) {
    try {
      var v = localStorage.getItem(PREFIXE + cle);
      return v === null ? defaut : v;
    } catch (e) { return defaut; }
  }

  function ecrire(cle, valeur) {
    try { localStorage.setItem(PREFIXE + cle, String(valeur)); return true; }
    catch (e) { return false; }
  }

  function oublier(cle) {
    try { localStorage.removeItem(PREFIXE + cle); } catch (e) {}
  }

  /* Le profil est le seul objet composé : on l'écrit en JSON, et on le relit
     en se méfiant de ce qu'on retrouve. Une valeur inconnue — réglage retiré
     d'une version à l'autre, mémoire modifiée à la main — ne doit pas
     empêcher l'application de démarrer : on retombe alors sur le défaut. */
  function lireObjet(cle) {
    var brut = lire(cle, '');
    if (!brut) return null;
    try {
      var o = JSON.parse(brut);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }

  function ecrireObjet(cle, objet) {
    try { return ecrire(cle, JSON.stringify(objet)); }
    catch (e) { return false; }
  }

  /* Tout retirer de cet appareil. Puisque rien n'est ailleurs, l'effacement
     doit être complet : on balaie toutes les clés « calmon. », et pas
     seulement celles qu'on pense avoir écrites. Une clé oubliée ici, c'est
     une donnée qui survit à un effacement annoncé comme total. */
  function toutOublier() {
    try {
      var aRetirer = [];
      for (var i = 0; i < localStorage.length; i++) {
        var cle = localStorage.key(i);
        if (cle && cle.indexOf(PREFIXE) === 0) aRetirer.push(cle);
      }
      aRetirer.forEach(function (c) { localStorage.removeItem(c); });
    } catch (e) {}
  }

  global.Memoire = {
    lire: lire,
    ecrire: ecrire,
    oublier: oublier,
    lireObjet: lireObjet,
    ecrireObjet: ecrireObjet,
    toutOublier: toutOublier
  };
})(window);

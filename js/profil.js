/* profil.js — le profil sensoriel, partagé par les trois jouets.

   Cinq réglages, communs à tous les jouets et non propres à chacun : c'est
   beaucoup plus simple, et ça couvre la vraie variation. Celui de la
   vibration n'apparaît que sur les appareils qui savent vibrer.

   Le profil se règle une fois, pas pendant l'usage : manipuler des réglages
   quand on est débordé est exactement le contraire du but. C'est pourquoi
   app.js met le jouet en pause tant que ce panneau est ouvert — il ne
   s'affiche jamais par-dessus un jouet en cours. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* L'intensité est le réglage le plus important de tous : le même jouet à
     demi-vitesse est une autre expérience. Les trois jouets multiplient leurs
     vitesses par ce facteur, et rien d'autre ne le fait. */
  var VITESSES = { lent: 0.55, moyen: 1, vif: 1.6 };

  /* ---- Les familles de teintes ----
     Le cahier des charges écartait le sélecteur de couleur, et il a raison :
     doser une couleur au curseur est un travail, pas un réglage. Mais une
     couleur peut compter énormément pour quelqu'un — jusqu'à décider si
     l'objet est utilisable ou non. D'où ce compromis : non pas une couleur à
     choisir, mais une famille à imposer. « Toutes » laisse à chaque jouet sa
     palette d'origine ; une famille choisie, et les trois jouets n'emploient
     plus que des nuances de celle-là.

     Les nuances restent au nombre de cinq, comme les palettes d'origine : les
     bandes du sable, les rangées de bulles et les mêlées du fluide gardent
     ainsi exactement le même dessin, à la teinte près.

     dh est l'écart de teinte entre la première et la dernière nuance : assez
     pour que cinq tons ne soient pas cinq fois le même, assez peu pour qu'on
     reconnaisse une seule couleur. */
  var FAMILLES = {
    toutes: null,
    bleu:   { h: 212, dh: 18 },
    vert:   { h: 148, dh: 20 },
    jaune:  { h: 46,  dh: 16 },
    orange: { h: 24,  dh: 14 },
    rose:   { h: 338, dh: 18 },
    violet: { h: 272, dh: 20 },
    gris:   { h: 214, dh: 8, terne: true }
  };

  var profil = {
    intensite: 'moyen',
    son: 'eteint',       /* éteint par défaut, toujours */
    vibration: false,    /* éteinte par défaut */
    couleurs: 'douces',
    teinte: 'toutes',
    vitesse: 1
  };

  var auChangement = null;

  function mouvementReduit() {
    return !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function valide(v, liste, defaut) {
    return liste.indexOf(v) >= 0 ? v : defaut;
  }

  function charger() {
    var garde = Memoire.lireObjet('profil') || {};

    /* « Mouvement réduit » ne peut pas vouloir dire « enlève le mouvement » :
       toute l'application est mouvement, il ne resterait rien. On en fait
       donc un défaut, pas une interdiction — le profil démarre sur « lent »,
       et la personne reste libre de monter. Un réglage déjà enregistré
       l'emporte : c'est un choix explicite, la préférence système ne l'est
       pas. */
    var intensiteDefaut = mouvementReduit() ? 'lent' : 'moyen';

    profil.intensite = valide(garde.intensite, ['lent', 'moyen', 'vif'], intensiteDefaut);
    profil.son       = valide(garde.son, ['eteint', 'doux', 'moyen'], 'eteint');
    profil.couleurs  = valide(garde.couleurs, ['douces', 'vives'], 'douces');
    profil.teinte    = valide(garde.teinte, Object.keys(FAMILLES), 'toutes');
    profil.vibration = garde.vibration === true && Son.vibrationPossible();
    profil.vitesse   = VITESSES[profil.intensite];

    Son.regler(profil.son);
    Son.reglerVibration(profil.vibration);
    return profil;
  }

  function enregistrer() {
    var ok = Memoire.ecrireObjet('profil', {
      intensite: profil.intensite,
      son: profil.son,
      vibration: profil.vibration,
      couleurs: profil.couleurs,
      teinte: profil.teinte
    });
    $('etat-profil').textContent = ok ? '' : 'Réglages temporaires. La mémoire du navigateur est indisponible.';
    return ok;
  }

  function courant() { return profil; }

  /* ---- La palette d'un jouet ----
     Chaque jouet appelle ceci au lieu de lire sa palette directement. Il
     fournit la sienne — celle qui sert quand la famille est « toutes » — et
     son caractère : une matière de sable n'a pas la saturation d'une bulle.

     Un cinquième jouet n'aurait donc rien à savoir des familles de teintes :
     il déclare sa palette et son caractère, et le réglage marche. */
  function palette(defaut, caractere) {
    var f = FAMILLES[profil.teinte];
    if (!f || !caractere) return defaut;

    var n = defaut.length;
    var sortie = [];
    for (var i = 0; i < n; i++) {
      var t = n > 1 ? i / (n - 1) : 0;
      var h = f.h + (t - 0.5) * 2 * f.dh;
      /* « Gris » n'est pas une famille comme les autres : c'est la même, à
         saturation presque nulle. Pour qui trouve la couleur elle-même de
         trop, c'est le seul réglage qui réponde. */
      var s = f.terne ? caractere.s * 0.18 : caractere.s;
      var cl = caractere.l0 + (caractere.l1 - caractere.l0) * t;
      sortie.push(versRvb(h, s, cl));
    }
    return sortie;
  }

  /* Teinte, saturation et clarté vers rouge, vert, bleu. On raisonne en TSL
     parce que « cinq nuances d'une même couleur » s'y écrit en une ligne,
     alors qu'en RVB il faudrait les poser une à une. */
  function versRvb(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;

    if (s === 0) {
      var g = Math.round(l * 255);
      return [g, g, g];
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return [canal(p, q, h + 1 / 3), canal(p, q, h), canal(p, q, h - 1 / 3)];
  }

  function canal(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    var v;
    if (t < 1 / 6) v = p + (q - p) * 6 * t;
    else if (t < 1 / 2) v = q;
    else if (t < 2 / 3) v = p + (q - p) * (2 / 3 - t) * 6;
    else v = p;
    return Math.round(v * 255);
  }

  /* Ce qui, dans le profil, oblige un jouet à refaire ses palettes et ses
     vignettes. app.js s'en sert pour ne reconstruire que quand il le faut. */
  function signatureCouleurs() {
    return profil.couleurs + '/' + profil.teinte;
  }

  /* ---- Le panneau ---- */

  function cocher(nomGroupe, valeur) {
    var cases = document.querySelectorAll('input[name="' + nomGroupe + '"]');
    for (var i = 0; i < cases.length; i++) {
      cases[i].checked = (cases[i].value === valeur);
    }
  }

  function remplir() {
    cocher('intensite', profil.intensite);
    cocher('son', profil.son);
    cocher('couleurs', profil.couleurs);
    cocher('teinte', profil.teinte);
    cocher('vibration', profil.vibration ? 'oui' : 'non');
    /* Masqué là où la vibration n'existe pas, plutôt qu'offert sans effet. */
    $('groupe-vibration').hidden = !Son.vibrationPossible();
    if (Son.interrupteurIOS()) {
      $('groupe-vibration').querySelector('legend').textContent = 'Retour tactile · Ondes';
      $('groupe-vibration').querySelector('.aide').textContent =
        'Dans Ondes, touche directement l’interrupteur Marée haute. Un léger déclic est possible selon iOS et tes réglages. Le dessin au doigt ne peut pas faire vibrer l’iPhone.';
    }
  }

  function surChangement(e) {
    var cible = e.target;
    if (!cible || cible.tagName !== 'INPUT' || !cible.checked) return;

    if (cible.name === 'intensite') {
      profil.intensite = cible.value;
      profil.vitesse = VITESSES[profil.intensite];
    } else if (cible.name === 'son') {
      profil.son = cible.value;
      /* Le geste qui coche « doux » est lui-même le geste qui autorise le
         son : c'est le bon moment pour réveiller le contexte audio. */
      Son.reveiller();
      Son.regler(profil.son);
    } else if (cible.name === 'vibration') {
      profil.vibration = (cible.value === 'oui');
      Son.reglerVibration(profil.vibration);
      if (profil.vibration) Son.vibrer(14);   /* un aperçu, une seule fois */
    } else if (cible.name === 'couleurs') {
      profil.couleurs = cible.value;
    } else if (cible.name === 'teinte') {
      profil.teinte = cible.value;
    } else {
      return;
    }

    enregistrer();
    if (auChangement) auChangement(profil);
  }

  function ouvrir() {
    remplir();
    $('panneau-profil').showModal();
  }

  function brancher(quand) {
    auChangement = quand || null;

    var panneau = $('panneau-profil');
    panneau.addEventListener('change', surChangement);
    $('profil-calme').addEventListener('click', function () {
      profil.intensite = 'lent';
      profil.vitesse = VITESSES.lent;
      profil.son = 'eteint';
      profil.vibration = false;
      profil.couleurs = 'douces';
      Son.regler('eteint');
      Son.reglerVibration(false);
      remplir();
      if (enregistrer()) $('etat-profil').textContent = 'Réglages calmes appliqués aux cinq jeux.';
      if (auChangement) auChangement(profil);
    });

    $('btn-essai').addEventListener('click', function () {
      /* Si le son est éteint, l'essai ne doit pas le rallumer en douce : on
         n'a alors rien à faire entendre. */
      Son.reveiller();
      Son.essai();
    });

    $('btn-fermer-profil').addEventListener('click', function () { panneau.close(); });
  }

  global.Profil = {
    charger: charger,
    courant: courant,
    palette: palette,
    signatureCouleurs: signatureCouleurs,
    brancher: brancher,
    ouvrir: ouvrir
  };
})(window);

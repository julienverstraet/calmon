/* son.js — le son, et la vibration.

   Les deux vivent ensemble parce qu'ils ont le même problème : ce sont les
   deux seuls retours non visuels qu'une page web sache produire, et ce sont
   les deux seuls qui puissent faire mal. Traverser vingt bulles d'un
   glissement, c'est vingt sons et vingt vibrations : dans les deux cas, le
   danger n'est pas un déclenchement, c'est leur somme.

   Tout est synthétisé, aucun fichier audio : l'application ne doit dépendre
   d'aucun réseau.

   La chaîne, de la fin vers le début :

       voix ─┬─> filtre passe-bas ─> bus (niveau) ─> limiteur ─> sortie ─> HP
       nappe ┘

   Le plafond n'est pas dans le réglage, il est dans le code (§ 9 du cahier
   des charges) :

   - SORTIE est fixe, au quart de la pleine échelle, et n'est jamais touchée ;
   - le limiteur est le dernier nœud avant elle, donc aucune crête ne passe,
     quoi qu'il arrive au-dessus ;
   - le réglage « moyen » est un cran sous le plafond, pas le plafond.

   Et la limite qu'il faut dire honnêtement : une page web ne commande pas le
   volume de l'appareil. Le plafond borne le signal, pas le niveau à
   l'oreille. C'est une précaution réelle, pas une garantie — d'où le bouton
   d'essai, et d'où le son éteint par défaut. */
(function (global) {
  'use strict';

  var SORTIE   = 0.25;   /* gain final, fixé dans le code : un quart de la
                            pleine échelle, quel que soit le réglage */
  var NIVEAUX  = { eteint: 0, doux: 0.38, moyen: 0.72 };  /* fraction du bus */
  var MAX_VOIX = 6;      /* polyphonie plafonnée : la plus ancienne cède */
  var ATTAQUE  = 0.012;  /* au moins dix millisecondes : une enveloppe qui
                            démarre à zéro échantillon produit un clic, le
                            transitoire le plus dur qu'on puisse fabriquer */
  var COUPURE  = 2600;   /* « doux » est d'abord une affaire d'aigus retirés */
  var ECART_POP = 0.040; /* intervalle minimal entre deux pops */

  var ctx = null, bus = null, filtre = null, bruit = null;
  var niveau = 'eteint';
  var voix = [];
  var dernierPop = 0;

  /* ---- Mise en route ----
     Le son ne démarre pas tout seul : un contexte créé sans geste de la
     personne reste endormi. On le crée donc au premier contact avec la page,
     et pas au moment d'en avoir besoin. Conséquence voulue : aucun son au
     chargement de la page, jamais. */
  function reveiller() {
    if (ctx) {
      try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
      return ctx;
    }
    try {
      var Ctor = global.AudioContext || global.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();

      var sortie = ctx.createGain();
      sortie.gain.value = SORTIE;
      sortie.connect(ctx.destination);

      /* Un DynamicsCompressorNode réglé en limiteur : seuil juste sous
         l'unité, genou nul, rapport très élevé, attaque très courte. C'est
         la vraie réponse à la saturation — sans lui, l'addition de plusieurs
         voix écrête et claque. */
      var limiteur = ctx.createDynamicsCompressor();
      limiteur.threshold.value = -2;
      limiteur.knee.value = 0;
      limiteur.ratio.value = 20;
      limiteur.attack.value = 0.003;
      limiteur.release.value = 0.12;
      limiteur.connect(sortie);

      bus = ctx.createGain();
      bus.gain.value = NIVEAUX[niveau] || 0;
      bus.connect(limiteur);

      filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.frequency.value = COUPURE;
      filtre.Q.value = 0.7;
      filtre.connect(bus);
    } catch (e) { ctx = null; }
    return ctx;
  }

  /* Le contexte est suspendu quand la page passe en arrière-plan. */
  function suspendre() {
    try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) {}
  }

  function regler(n) {
    niveau = (n === 'doux' || n === 'moyen') ? n : 'eteint';
    if (!bus || !ctx) return;
    /* Une rampe, jamais un saut : un changement de gain instantané s'entend
       comme un clic. */
    try {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(NIVEAUX[niveau], ctx.currentTime, 0.03);
    } catch (e) {}
  }

  function actif() { return niveau !== 'eteint'; }

  /* ---- Les voix ----
     Six au plus. Au-delà, la plus ancienne est éteinte en vingt
     millisecondes — assez pour ne pas claquer, assez peu pour libérer la
     place tout de suite. */
  function placeLibre() {
    var t = ctx.currentTime;
    voix = voix.filter(function (v) { return v.fin > t; });
    while (voix.length >= MAX_VOIX) {
      var vieille = voix.shift();
      try {
        vieille.gain.gain.cancelScheduledValues(t);
        vieille.gain.gain.setTargetAtTime(0.0001, t, 0.006);
        vieille.osc.stop(t + 0.05);
      } catch (e) {}
    }
  }

  /* ---- Le pop des bulles ----
     Court et grave : soixante à quatre-vingts millisecondes, une chute de
     hauteur rapide, et une variation aléatoire d'un pop à l'autre — un son
     identique répété vingt fois devient mécanique, puis irritant. */
  function pop() {
    if (!actif() || !reveiller()) return;
    var t = ctx.currentTime;
    if (t - dernierPop < ECART_POP) return;
    dernierPop = t;
    placeLibre();

    var variation = 0.94 + Math.random() * 0.12;   /* ± 6 % de hauteur */
    var duree = 0.075;

    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190 * variation, t);
    osc.frequency.exponentialRampToValueAtTime(68 * variation, t + duree);

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.5, t + ATTAQUE);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duree + 0.03);

    osc.connect(gain);
    gain.connect(filtre);
    osc.start(t);
    osc.stop(t + duree + 0.06);

    voix.push({ osc: osc, gain: gain, fin: t + duree + 0.06 });
  }

  /* ---- La nappe ----
     Un bruit filtré continu, pour le sable qui coule et le souffle du
     fluide. Ce n'est pas une voix : elle ne compte pas dans la polyphonie,
     elle ne se déclenche pas, elle enfle et s'éteint. Son volume est visé,
     jamais posé : setTargetAtTime lisse les variations, sinon le gain suit
     les secousses du doigt et grésille.

     Le même tampon de bruit sert à toutes les nappes : deux secondes
     bouclées, créées une seule fois. */
  function tampon() {
    if (bruit) return bruit;
    var n = Math.floor(ctx.sampleRate * 2);
    bruit = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = bruit.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return bruit;
  }

  function nappe(coupure, gainMax) {
    if (!reveiller()) return { viser: function () {}, arreter: function () {} };
    var src = ctx.createBufferSource();
    src.buffer = tampon();
    src.loop = true;

    var passeBas = ctx.createBiquadFilter();
    passeBas.type = 'lowpass';
    passeBas.frequency.value = coupure;
    passeBas.Q.value = 0.6;

    var gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(passeBas);
    passeBas.connect(gain);
    gain.connect(filtre);
    try { src.start(); } catch (e) {}

    var vivante = true;
    return {
      viser: function (v) {
        if (!vivante || !ctx) return;
        var cible = actif() ? Math.max(0.0001, Math.min(1, v)) * gainMax : 0.0001;
        try { gain.gain.setTargetAtTime(cible, ctx.currentTime, 0.09); } catch (e) {}
      },
      arreter: function () {
        if (!vivante) return;
        vivante = false;
        try {
          var t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0.0001, t, 0.05);
          src.stop(t + 0.4);
        } catch (e) {}
      }
    };
  }

  /* ---- L'essai ----
     On règle le niveau avant de tendre l'appareil, jamais pendant. Trois pops
     espacés, et une nappe qui enfle puis retombe : les deux familles de sons
     que les jouets produisent. */
  function essai() {
    if (!actif() || !reveiller()) return;
    pop();
    setTimeout(pop, 260);
    setTimeout(pop, 520);
    var n = nappe(900, 0.5);
    setTimeout(function () { n.viser(0.8); }, 760);
    setTimeout(function () { n.viser(0); }, 1500);
    setTimeout(function () { n.arreter(); }, 2100);
  }

  /* ---- La vibration ----
     Deux conditions, et non une seule — le raisonnement est celui de
     signal.js dans Time'On.

     D'abord l'API : navigator.vibrate existe sur Android, pas sur iPhone.
     Mais elle existe aussi sur un ordinateur de bureau, qui n'a pourtant
     aucun vibreur : le navigateur l'expose et accepte l'appel sans que rien
     ne se passe. S'en tenir à l'API laisserait donc sur PC un réglage sans
     effet, c'est-à-dire exactement ce qu'on cherchait à éviter.

     D'où la seconde : l'appareil doit être piloté au doigt. C'est une
     déduction, pas une certitude — le web ne sait pas dire s'il y a un
     vibreur — et dans le doute elle masque l'option plutôt que d'en proposer
     une qui ne ferait rien. */
  function vibrationPossible() {
    if (typeof navigator === 'undefined') return false;
    if (typeof navigator.vibrate !== 'function') return false;
    if (!(navigator.maxTouchPoints > 0)) return false;
    return !!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
  }

  var vibreOn = false;
  var derniereVibration = 0;
  var ECART_VIBRATION = 70;   /* millisecondes : traverser vingt bulles d'un
                                 glissement ne doit pas produire un
                                 bourdonnement continu */

  function reglerVibration(oui) {
    vibreOn = !!oui && vibrationPossible();
  }

  function vibrer(ms) {
    if (!vibreOn) return;
    var t = Date.now();
    if (t - derniereVibration < ECART_VIBRATION) return;
    derniereVibration = t;
    /* Refusé si la page n'a pas le focus : on n'en fait pas un cas d'erreur. */
    try { navigator.vibrate(ms || 12); } catch (e) {}
  }

  global.Son = {
    reveiller: reveiller,
    suspendre: suspendre,
    regler: regler,
    actif: actif,
    pop: pop,
    nappe: nappe,
    essai: essai,
    vibrer: vibrer,
    reglerVibration: reglerVibration,
    vibrationPossible: vibrationPossible
  };
})(window);

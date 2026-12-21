/* app.js — le canvas, les doigts, la boucle, et ce qui relie les cinq jeux.

   Il n'y a pas d'écran de choix : à l'ouverture, on arrive directement dans le
   dernier jouet utilisé. En moment de crise, personne ne navigue dans un menu.

   Tout ce qui est commun est ici, et chaque jouet n'a donc à s'occuper que de
   sa matière. C'est ce qui fait qu'un autre jeu ne coûtera qu'un
   fichier.

   ---- Le contrat des jouets ----

   Chaque jouet se déclare dans le registre global Jouets, sous sa clé, avec :

     nom          le libellé du sélecteur
     description  le nom accessible du canvas
     vignette(ctx, l, h, profil)     dessine la vignette du sélecteur
     creer(l, h, profil)             -> une instance, qui expose :
         redimensionner(l, h)        le canvas a changé de taille
         pas(dt, pointeurs, l, h)    avance la simulation d'un temps dt
         dessiner(ctx)               dessine l'image
         arreter()                   libère ce qui sonne

   Les coordonnées, les tailles et les distances sont toutes en pixels du
   canvas — jamais en pixels CSS. Un jouet n'a ainsi aucune conversion à
   faire, et aucune raison de connaître devicePixelRatio.

   « arreter » veut dire « fais taire », et non « meurs » : on l'appelle aussi
   quand la page passe en arrière-plan ou quand les réglages s'ouvrent, et le
   jouet reste utilisable tel quel. */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* L'ordre du sélecteur, et il ne change jamais : même geste à chaque fois.
     Le sable d'abord — c'est là qu'on arrive à la toute première visite. */
  var ORDRE = ['sable', 'bulles', 'fluide', 'ondes', 'jardin'];

  var toile, ctx, scene;
  var instance = null, cleCourante = '';
  var profil = null;
  /* Deux signatures de couleurs, et non une : les vignettes suivent le
     réglage à chaque clic, alors que le jouet n'est refait qu'à la fermeture
     du panneau. Avec une seule, la mise à jour des vignettes effacerait la
     trace de ce que le jouet, lui, a réellement été construit avec. */
  var couleursAffichees = '';
  var couleursDuJouet = '';
  var pointeurs = new Map();
  var boite = { left: 0, top: 0, width: 1, height: 1 };
  var echelle = 1;
  var animation = 0, dernierTemps = 0;
  var enPause = false, fondu = null;

  /* ============ Le canvas ============ */

  /* Un canvas plein écran rendu en 3× sur un téléphone, c'est neuf fois les
     pixels : c'est le premier tueur de performance, loin devant le reste.
     Deux suffit amplement pour des grains, des bulles et des taches molles. */
  function ratio() {
    return Math.min(2, global.devicePixelRatio || 1);
  }

  function mesurer() {
    boite = toile.getBoundingClientRect();
  }

  function ajuster() {
    mesurer();
    echelle = ratio();
    var l = Math.max(1, Math.round(boite.width * echelle));
    var h = Math.max(1, Math.round(boite.height * echelle));
    /* Écrire width ou height efface le canvas, même pour la même valeur : on
       ne le fait donc que si la taille a vraiment changé. */
    if (toile.width !== l || toile.height !== h) {
      toile.width = l;
      toile.height = h;
    }
    if (instance) instance.redimensionner(toile.width, toile.height);
  }

  /* ============ Les doigts ============
     Pointer Events, et non souris et tactile séparément : un seul chemin de
     code pour le doigt, le stylet et la souris. Les pointeurs multiples
     arrivent alors gratuitement, et deux mains valent nettement mieux
     qu'une. */

  function versCanvas(e) {
    return {
      x: (e.clientX - boite.left) * (toile.width / Math.max(1, boite.width)),
      y: (e.clientY - boite.top) * (toile.height / Math.max(1, boite.height))
    };
  }

  function surAppui(e) {
    /* La capture garantit que le reste du geste nous revient même si le doigt
       sort du canvas : sans elle, un glissement qui dépasse le bord laisse un
       pointeur bloqué en position basse. */
    try { toile.setPointerCapture(e.pointerId); } catch (err) {}
    mesurer();
    var p = versCanvas(e);
    pointeurs.set(e.pointerId, { x: p.x, y: p.y, px: p.x, py: p.y });

    /* Le son ne démarre pas tout seul : c'est ce geste-ci qui l'autorise. Et
       s'il est éteint, on ne crée même pas de contexte audio. */
    if (Son.actif()) Son.reveiller();
    var accepte = !instance.appui || instance.appui(pointeurs.get(e.pointerId)) !== false;
    if (accepte && cleCourante !== 'bulles') Son.vibrer(10);
    e.preventDefault();
  }

  function surMouvement(e) {
    var pt = pointeurs.get(e.pointerId);
    if (!pt) return;
    var p = versCanvas(e);
    pt.x = p.x;
    pt.y = p.y;
    e.preventDefault();
  }

  function surRelache(e) {
    pointeurs.delete(e.pointerId);
    try { toile.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  function listePointeurs() {
    var liste = [];
    pointeurs.forEach(function (p) { liste.push(p); });
    return liste;
  }

  /* ============ La boucle ============ */

  function image(t) {
    animation = requestAnimationFrame(image);

    var dt = (t - dernierTemps) / 1000;
    dernierTemps = t;
    /* Un pas plafonné : après un retour d'arrière-plan ou une image sautée,
       on ne rattrape pas le temps perdu d'un coup — ce serait un sursaut, et
       un sursaut est exactement ce qu'on ne veut pas ici. */
    if (!(dt > 0)) return;
    if (dt > 0.05) dt = 0.05;

    var liste = listePointeurs();
    if (instance) {
      instance.pas(dt, liste, toile.width, toile.height);
      instance.dessiner(ctx);
    }

    /* Le segment parcouru depuis l'image précédente est ce que les jouets
       consomment : c'est lui qui fait crever les bulles au passage et qui
       donne au sable un filet continu. Il se referme ici. */
    for (var i = 0; i < liste.length; i++) {
      liste[i].px = liste[i].x;
      liste[i].py = liste[i].y;
    }
  }

  function lancerBoucle() {
    if (animation || enPause) return;
    dernierTemps = performance.now();
    animation = requestAnimationFrame(image);
  }

  function arreterBoucle() {
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
  }

  /* On coupe tout quand l'onglet passe en arrière-plan : sinon la batterie se
     vide pour une animation que personne ne regarde. */
  function pause(oui) {
    enPause = oui;
    if (oui) {
      arreterBoucle();
      pointeurs.clear();
      if (instance) instance.arreter();
      Son.suspendre();
    } else {
      if (Son.actif()) Son.reveiller();
      lancerBoucle();
    }
  }

  /* ============ Les jouets ============ */

  function choisir(cle, forcer) {
    if (!Jouets[cle]) cle = ORDRE[0];
    if (cle === cleCourante && !forcer) return;

    // À chaque changement, une nouvelle scène entre progressivement.
    // Les sollicitations répétées ne peuvent pas cumuler plusieurs fondus.
    if (instance && toile.animate) {
      if (fondu) fondu.cancel();
      if (profil.confort) {
        fondu = toile.animate([{opacity:0}, {opacity:getComputedStyle(toile).opacity}],
          {duration:600, easing:'ease-in-out'});
      }
    }
    if (instance) instance.arreter();
    pointeurs.clear();
    cleCourante = cle;
    $('maree').hidden = cle !== 'ondes';
    $('niveau').checked = false;

    ajuster();
    ctx.clearRect(0, 0, toile.width, toile.height);
    instance = Jouets[cle].creer(toile.width, toile.height, profil);
    couleursDuJouet = Profil.signatureCouleurs();

    /* Un canvas n'est pas lisible par un lecteur d'écran, et il n'y a rien à
       y lire : on lui donne un nom qui décrit ce que c'est, sans prétendre le
       rendre navigable. */
    toile.setAttribute('aria-label', Jouets[cle].description);

    var boutons = document.querySelectorAll('.jouet');
    for (var i = 0; i < boutons.length; i++) {
      boutons[i].setAttribute('aria-pressed', boutons[i].dataset.cle === cle ? 'true' : 'false');
    }

    Memoire.ecrire('jouet', cle);
  }

  function construireSelecteur() {
    var hote = $('jouets');
    hote.textContent = '';

    ORDRE.forEach(function (cle) {
      var jouet = Jouets[cle];
      if (!jouet) return;

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jouet';
      b.dataset.cle = cle;
      b.setAttribute('aria-pressed', 'false');

      var cv = document.createElement('canvas');
      cv.dataset.cle = cle;
      cv.setAttribute('aria-hidden', 'true');
      b.appendChild(cv);

      var nom = document.createElement('span');
      nom.textContent = jouet.nom;
      b.appendChild(nom);

      b.addEventListener('click', function () { choisir(cle); });
      hote.appendChild(b);
    });

    /* Le même jeu de vignettes sert d'aperçu dans les réglages : le panneau
       recouvre le sélecteur, et choisir une teinte sans en voir l'effet
       obligerait à refermer pour regarder, puis à rouvrir. */
    var apercu = $('apercu-teinte');
    apercu.textContent = '';
    ORDRE.forEach(function (cle) {
      if (!Jouets[cle]) return;
      var cv = document.createElement('canvas');
      cv.dataset.cle = cle;
      apercu.appendChild(cv);
    });

    dessinerVignettes();
  }

  /* Chaque vignette est dessinée par son jouet, et jamais ailleurs : aucune
     icône n'est téléchargée, et elle suit les réglages de couleur sans que
     personne ait à les lui répéter. */
  function peindre(liste, cote) {
    var taille = Math.round(cote * ratio());
    for (var i = 0; i < liste.length; i++) {
      var cv = liste[i];
      var jouet = Jouets[cv.dataset.cle];
      if (!jouet) continue;
      if (cv.width !== taille) { cv.width = taille; cv.height = taille; }
      jouet.vignette(cv.getContext('2d'), taille, taille, profil);
    }
  }

  function dessinerVignettes() {
    peindre(document.querySelectorAll('.jouet canvas'), 44);
    peindre(document.querySelectorAll('#apercu-teinte canvas'), 46);
    couleursAffichees = Profil.signatureCouleurs();
  }

  /* ============ Thème clair / sombre ============
     Par défaut on suit le réglage de l'appareil. Dès que la personne appuie
     sur le bouton, son choix l'emporte et il est mémorisé. Même mécanique que
     dans Pictool, Com'On et Time'On. */

  function themeActuel() {
    var t = document.documentElement.dataset.theme;
    if (t === 'clair' || t === 'sombre') return t;
    return (global.matchMedia && global.matchMedia('(prefers-color-scheme: light)').matches)
      ? 'clair' : 'sombre';
  }

  function majBoutonTheme() {
    var clair = themeActuel() === 'clair';
    $('icone-soleil').toggleAttribute('hidden', clair);      /* on montre l'icône du thème vers
                                              lequel on irait */
    $('icone-lune').toggleAttribute('hidden', !clair);
    $('btn-theme').setAttribute('aria-label',
      clair ? 'Passer en thème sombre' : 'Passer en thème clair');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = clair ? '#EEF2F6' : '#1D2733';
  }

  function appliquerTheme(t) {
    document.documentElement.dataset.theme = t;
    Memoire.ecrire('theme', t);
    majBoutonTheme();
  }

  /* ============ Plein écran ============
     Faire disparaître le navigateur change beaucoup l'expérience. Mais
     requestFullscreen n'existe pas sur iPhone : Safari n'y autorise le plein
     écran que pour les vidéos, et document.fullscreenEnabled y renvoie false.
     On détecte donc, et on masque le bouton là où il ne marche pas plutôt que
     d'en offrir un sans effet. Le chemin de remplacement, là-bas, est
     « ajouter à l'écran d'accueil ». */

  function pleinEcranPossible() {
    return !!(document.fullscreenEnabled &&
      document.documentElement.requestFullscreen);
  }

  function majBoutonPlein() {
    var dedans = !!document.fullscreenElement;
    $('icone-plein').hidden = dedans;
    $('icone-reduit').hidden = !dedans;
    $('btn-plein').setAttribute('aria-label', dedans ? 'Quitter le plein écran' : 'Plein écran');
  }

  function basculerPlein() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  }

  /* ============ Démarrage ============ */

  function demarrer() {
    toile = $('toile');
    scene = toile.parentNode;
    ctx = toile.getContext('2d');

    var theme = Memoire.lire('theme', '');
    if (theme === 'clair' || theme === 'sombre') document.documentElement.dataset.theme = theme;
    majBoutonTheme();

    profil = Profil.charger();

    function tactile() {
      $('niveau').toggleAttribute('switch', profil.vibration && Son.interrupteurIOS());
    }
    tactile();
    $('niveau').addEventListener('change', function () {
      if (!instance.maree) return;
      instance.maree(this.checked);
      Son.vibrer(12);
    });
    construireSelecteur();

    /* À la toute première visite, on arrive dans le sable. */
    choisir(Memoire.lire('jouet', ORDRE[0]), true);

    toile.addEventListener('pointerdown', surAppui);
    toile.addEventListener('pointermove', surMouvement);
    toile.addEventListener('pointerup', surRelache);
    toile.addEventListener('pointercancel', surRelache);
    /* Le menu contextuel de l'appui long interromprait le geste au moment où
       il devient intéressant. */
    toile.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* ResizeObserver plutôt que l'événement resize : il voit aussi le passage
       en plein écran, la rotation et l'apparition des barres système, que
       resize ne signale pas toujours. */
    if (global.ResizeObserver) {
      new ResizeObserver(function () { ajuster(); }).observe(scene);
    } else {
      global.addEventListener('resize', ajuster);
    }
    // Sur iPhone, les barres du navigateur changent encore après la rotation.
    // Recaler uniquement le jeu. Le zoom et les panneaux gardent leur défilement.
    var vue = global.visualViewport, demande = 0, finRotation;
    function recaler() {
      demande = 0;
      if (vue && Math.abs(vue.scale - 1) > 0.01) return;
      var h = Math.round(vue ? vue.height : global.innerHeight);
      if (h > 0) document.body.style.setProperty('--hauteur-visible', h + 'px');
      if (document.querySelector('dialog[open]')) return;
      if (global.scrollY || global.scrollX) global.scrollTo(0, 0);
      if (document.body.scrollTop) document.body.scrollTop = 0;
      if (!global.ResizeObserver) ajuster();
    }
    function planifier() {
      if (!demande) demande = requestAnimationFrame(recaler);
    }
    function rotation() {
      planifier();
      clearTimeout(finRotation);
      finRotation = setTimeout(planifier, 450);
    }
    global.addEventListener('orientationchange', rotation);
    global.addEventListener('resize', planifier);
    global.addEventListener('pageshow', planifier);
    if (vue) {
      vue.addEventListener('resize', planifier);
      vue.addEventListener('scroll', planifier);
    }
    document.addEventListener('close', rotation, true);
    planifier();

    document.addEventListener('visibilitychange', function () {
      pause(document.hidden || panneau.open || $('suite-about').open);
    });

    var prochainTheme = 0;
    $('btn-theme').addEventListener('click', function () {
      if (profil.verrouille || performance.now() < prochainTheme) return;
      prochainTheme = performance.now() + 1200;
      appliquerTheme(themeActuel() === 'clair' ? 'sombre' : 'clair');
    });

    if (pleinEcranPossible()) {
      $('btn-plein').hidden = false;
      majBoutonPlein();
      $('btn-plein').addEventListener('click', basculerPlein);
      document.addEventListener('fullscreenchange', function () {
        majBoutonPlein();
        /* La bascule redessine la page : on attend qu'elle soit posée avant
           de mesurer, sinon on mesure l'ancienne taille. */
        setTimeout(ajuster, 120);
      });
    }

    /* Les réglages mettent le jouet en pause tant qu'ils sont ouverts : ils ne
       s'affichent jamais par-dessus un jouet en cours, et on ne manipule pas
       des réglages d'une main pendant qu'on joue de l'autre. */
    var panneau = $('panneau-profil');
    $('suite-about').addEventListener('suite-open', function () { pause(true); });
    $('suite-about').addEventListener('close', function () { pause(document.hidden || panneau.open); });
    $('btn-profil').addEventListener('click', function () {
      pause(true);
      Profil.ouvrir();
    });
    panneau.addEventListener('close', function () {
      /* Les couleurs sont cuites dans les palettes et les vignettes des
         jouets : si elles ont changé, le jouet est refait. Le reste —
         l'intensité surtout — est lu à chaque image, donc s'applique sans
         rien refaire. */
      if (Profil.signatureCouleurs() !== couleursDuJouet) {
        dessinerVignettes();
        choisir(cleCourante, true);
      }
      pause(false);
    });

    Profil.brancher(function () {
      tactile();
      /* L'aperçu dans le panneau doit répondre au clic qui change la teinte,
         et non à la fermeture : c'est lui qui dit à quoi on s'engage. */
      if (Profil.signatureCouleurs() !== couleursAffichees) dessinerVignettes();
    });

    lancerBoucle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})(window);

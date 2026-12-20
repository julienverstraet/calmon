/* sable.js — le doigt verse du sable, les grains tombent et s'empilent.

   Registre : on construit. La matière s'accumule et le tas reste — c'est ce
   qui distingue ce jouet du fluide, où rien ne se dépose.

   Automate cellulaire : chaque grain tente de descendre, puis en diagonale au
   hasard si la case du dessous est prise. Parcours de bas en haut, dans un
   tableau typé.

   Deux règles de § 10 valent pour tout le fichier :

   - la simulation est découplée de l'affichage. La grille a sa résolution
     propre, et on l'étire ensuite sur le canvas ; rien ici n'est indexé sur
     la taille de l'écran ;
   - pas de lissage à l'affichage. Les grains doivent rester nets, donc
     imageSmoothingEnabled reste faux. */
(function (global) {
  'use strict';

  var Jouets = global.Jouets = global.Jouets || {};

  /* Le petit côté de l'écran porte toujours ce nombre de cases, et l'autre
     suit le rapport de l'écran : des cases carrées, une résolution qui ne
     dépend pas de la définition de l'écran, et de l'ordre de grandeur annoncé
     — 120 × 200 sur un téléphone tenu debout. */
  var COTE = 120;
  var CASES_MAX = 300;

  /* Le sable s'accumule, et un écran plein serait un jouet mort : il ne
     répondrait plus. Passé ce taux de remplissage, la rangée du bas se met
     donc à laisser filer du sable, d'autant plus vite que l'écran est plein.
     En deçà, rien ne s'écoule et le tas reste — l'écoulement ne se voit
     qu'au moment où, sans lui, il n'y aurait plus rien à faire. */
  var SEUIL_ECOULEMENT = 0.55;

  /* Les couleurs sont celles de la matière, pas de l'interface : elles ne
     changent pas avec le thème. Des bandes se forment parce que la teinte
     versée change lentement avec le temps — le tas garde ainsi la trace de
     l'ordre dans lequel on l'a construit. */
  var PALETTES = {
    douces: [
      [214, 196, 166], [196, 173, 139], [170, 148, 122],
      [152, 170, 182], [128, 150, 170]
    ],
    vives: [
      [245, 196, 80], [232, 146, 62], [214, 100, 96],
      [96, 180, 190], [92, 140, 212]
    ]
  };

  /* Le caractère de la matière, quand une famille de teintes est imposée :
     du sable est mat, et plus clair en surface qu'en profondeur. C'est tout
     ce que le jouet a à dire sur les couleurs — le reste est dans profil.js,
     et vaut pour les trois jouets. */
  var CARACTERE = {
    douces: { s: 30, l0: 72, l1: 44 },
    vives:  { s: 60, l0: 70, l1: 42 }
  };

  function palette(profil) {
    return Profil.palette(PALETTES[profil.couleurs] || PALETTES.douces,
                          CARACTERE[profil.couleurs] || CARACTERE.douces);
  }

  function dimensions(l, h) {
    var c, r;
    if (h >= l) {
      c = COTE;
      r = Math.max(COTE, Math.min(CASES_MAX, Math.round(COTE * h / Math.max(1, l))));
    } else {
      r = COTE;
      c = Math.max(COTE, Math.min(CASES_MAX, Math.round(COTE * l / Math.max(1, h))));
    }
    return { c: c, r: r };
  }

  function creer(l, h, profil) {
    var c = 0, r = 0;
    var grille = null;          /* 0 = vide, 1..n = indice de couleur */
    var nbGrains = 0;
    var toile = null, ctxToile = null, image = null, vue = null;
    var couleurs = [];          /* la palette, déjà en 0xAABBGGRR */
    var temps = 0;
    var reste = 0;              /* reliquat de temps entre deux pas de simulation */
    var bouges = 0;             /* grains qui ont bougé au dernier pas : c'est
                                   la « quantité de sable qui tombe », donc le
                                   volume de la nappe */
    var sens = 0;
    var nappe = null;

    function preparerCouleurs() {
      var p = palette(profil);
      couleurs = p.map(function (rgb) {
        /* Uint32 en petit-boutiste : 0xAABBGGRR. */
        return (255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0];
      });
    }

    function redimensionner(nl, nh) {
      var d = dimensions(nl, nh);
      if (d.c === c && d.r === r) return;

      var ancienne = grille, ac = c, ar = r;
      c = d.c; r = d.r;
      grille = new Uint8Array(c * r);
      nbGrains = 0;

      /* On ne jette pas le tas parce que l'écran a tourné ou qu'on est passé
         en plein écran : on le rééchantillonne au plus proche. Ce n'est pas
         fidèle au grain près, mais le tas reste — et c'est tout ce que la
         personne regarde. */
      if (ancienne && ac > 0 && ar > 0) {
        for (var y = 0; y < r; y++) {
          var sy = Math.min(ar - 1, Math.floor(y * ar / r));
          for (var x = 0; x < c; x++) {
            var sx = Math.min(ac - 1, Math.floor(x * ac / c));
            var v = ancienne[sy * ac + sx];
            if (v) { grille[y * c + x] = v; nbGrains++; }
          }
        }
      }

      toile = document.createElement('canvas');
      toile.width = c; toile.height = r;
      ctxToile = toile.getContext('2d');
      image = ctxToile.createImageData(c, r);
      vue = new Uint32Array(image.data.buffer);
    }

    /* ---- Verser ----
       On sème le long du segment parcouru depuis l'image précédente, et pas
       seulement sous le doigt : sans cela, un geste rapide laisse des paquets
       espacés au lieu d'un filet continu. */
    let credit = 0, depart = 0;
    function verser(pointeurs, dt, lCanvas, hCanvas) {
      var debit = 900 * profil.vitesse;
      var nb = Math.min(160, Math.round(debit * dt));
      if (profil.confort) {
        // Débit total indépendant du nombre de doigts et du taux de rafraîchissement.
        credit += 220 * dt;
        nb = Math.floor(credit);
        credit -= nb;
      }
      if (nb <= 0) return;

      var base = Math.floor(temps * (profil.confort ? 0.09 : 0.18)) % couleurs.length;

      for (var p = 0; p < pointeurs.length; p++) {
        var pt = pointeurs[(depart + p) % pointeurs.length];
        var grains = profil.confort ? Math.ceil((nb - p) / pointeurs.length) : nb;
        if (profil.confort && p === pointeurs.length - 1) depart = (depart + nb) % pointeurs.length;
        var gx = pt.x / Math.max(1, lCanvas) * c;
        var gy = pt.y / Math.max(1, hCanvas) * r;
        var gpx = pt.px / Math.max(1, lCanvas) * c;
        var gpy = pt.py / Math.max(1, hCanvas) * r;

        for (var i = 0; i < grains; i++) {
          var t = Math.random();
          var cx = gpx + (gx - gpx) * t;
          var cy = gpy + (gy - gpy) * t;

          /* Un disque, pas un carré : le filet doit avoir une épaisseur, et
             un tirage uniforme dans un carré se verrait aux coins. */
          var a = Math.random() * Math.PI * 2;
          var d = Math.sqrt(Math.random()) * 2.6;
          var x = Math.round(cx + Math.cos(a) * d);
          var y = Math.round(cy + Math.sin(a) * d);
          if (x < 0 || x >= c || y < 0 || y >= r) continue;

          var idx = y * c + x;
          if (grille[idx]) continue;
          /* Une teinte sur sept vient de la bande suivante : sans cela, le
             passage d'une bande à l'autre est une ligne nette, et le tas a
             l'air imprimé plutôt que versé. */
          var k = (base + (Math.random() < 0.14 ? 1 : 0)) % couleurs.length;
          grille[idx] = k + 1;
          nbGrains++;
        }
      }
    }

    /* ---- Un pas de simulation ----
       De bas en haut. Un grain déplacé vers la rangée du dessous n'est pas
       repris dans le même pas, puisque cette rangée est déjà traitée : c'est
       ce qui donne une chute régulière plutôt qu'une téléportation. */
    function pasSimulation() {
      bouges = 0;
      sens = 1 - sens;

      for (var y = r - 2; y >= 0; y--) {
        var debut = sens ? 0 : c - 1;
        var fin = sens ? c : -1;
        var incr = sens ? 1 : -1;

        for (var x = debut; x !== fin; x += incr) {
          var i = y * c + x;
          var v = grille[i];
          if (!v) continue;

          var bas = i + c;
          if (!grille[bas]) {
            grille[bas] = v; grille[i] = 0; bouges++;
            continue;
          }

          /* En diagonale, et au hasard du côté : toujours le même côté
             d'abord et les tas penchent tous dans la même direction. */
          var dir = Math.random() < 0.5 ? -1 : 1;
          var x1 = x + dir;
          if (x1 >= 0 && x1 < c && !grille[bas + dir]) {
            grille[bas + dir] = v; grille[i] = 0; bouges++;
            continue;
          }
          var x2 = x - dir;
          if (x2 >= 0 && x2 < c && !grille[bas - dir]) {
            grille[bas - dir] = v; grille[i] = 0; bouges++;
          }
        }
      }

      ecouler();
    }

    function ecouler() {
      var taux = nbGrains / (c * r);
      if (taux <= SEUIL_ECOULEMENT) return;

      /* D'autant plus vite que l'écran est plein : imperceptible juste au-delà
         du seuil, franc quand il n'y a presque plus de place. */
      var force = (taux - SEUIL_ECOULEMENT) / (1 - SEUIL_ECOULEMENT);
      var nb = Math.ceil(force * c * 0.12);
      var derniere = (r - 1) * c;

      for (var i = 0; i < nb; i++) {
        var x = (Math.random() * c) | 0;
        if (grille[derniere + x]) {
          grille[derniere + x] = 0;
          nbGrains--;
          bouges++;
        }
      }
    }

    function pas(dt, pointeurs, lCanvas, hCanvas) {
      temps += dt;

      if (pointeurs.length) verser(pointeurs, dt, lCanvas, hCanvas);

      /* Une cadence propre à la simulation, et non une par image : sur un
         écran à 120 Hz, le sable tomberait deux fois plus vite que sur un
         écran à 60 Hz. Le reliquat est reporté, donc la vitesse ne dépend pas
         non plus de la régularité des images. */
      var cadence = 55 * profil.vitesse;
      reste += dt * cadence;
      var tours = Math.min(3, Math.floor(reste));   /* jamais plus de trois pas
                                                       d'affilée : après une
                                                       pause, on ne rattrape
                                                       pas le temps perdu */
      reste -= Math.floor(reste);
      for (var i = 0; i < tours; i++) pasSimulation();

      /* ---- Le son ----
         Une nappe, pas un grain par grain : elle enfle quand on verse et
         s'éteint quand on s'arrête. Elle n'est créée qu'au premier geste, et
         seulement si le son est allumé — rien ne sonne au chargement. */
      if (Son.actif()) {
        if (!nappe && (pointeurs.length || bouges > 0)) nappe = Son.nappe(1000, 0.55);
        if (nappe) nappe.viser(Math.min(1, bouges / 420));
      } else if (nappe) {
        nappe.viser(0);
      }
    }

    function dessiner(ctx) {
      var n = c * r;
      for (var i = 0; i < n; i++) {
        var v = grille[i];
        vue[i] = v ? couleurs[v - 1] : 0;
      }
      ctxToile.putImageData(image, 0, 0);

      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.imageSmoothingEnabled = profil.confort;
      ctx.drawImage(toile, 0, 0, ctx.canvas.width, ctx.canvas.height);
    }

    function arreter() {
      if (nappe) { nappe.arreter(); nappe = null; }
    }

    preparerCouleurs();
    redimensionner(l, h);

    return {
      redimensionner: redimensionner,
      pas: pas,
      dessiner: dessiner,
      arreter: arreter
    };
  }

  /* ---- La vignette du sélecteur ----
     Dessinée par le jouet lui-même, comme les deux autres : aucune icône
     n'est téléchargée, et un quatrième jouet ne coûterait toujours qu'un
     fichier. */
  function vignette(ctx, l, h, profil) {
    var p = palette(profil);
    ctx.clearRect(0, 0, l, h);

    /* Un tas en trois bandes, et trois grains qui tombent au-dessus. */
    var base = h * 0.84;
    var bandes = [[0.52, p[2]], [0.34, p[1]], [0.18, p[0]]];
    for (var i = 0; i < bandes.length; i++) {
      var haut = h * bandes[i][0];
      var rgb = bandes[i][1];
      ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      ctx.beginPath();
      ctx.moveTo(l * 0.5 - (base - haut) * 1.15, base);
      ctx.lineTo(l * 0.5, haut);
      ctx.lineTo(l * 0.5 + (base - haut) * 1.15, base);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgb(' + p[0][0] + ',' + p[0][1] + ',' + p[0][2] + ')';
    var grains = [[0.40, 0.12], [0.52, 0.05], [0.62, 0.15]];
    for (var g = 0; g < grains.length; g++) {
      ctx.beginPath();
      ctx.arc(l * grains[g][0], h * grains[g][1] + h * 0.04, Math.max(1, l * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  Jouets.sable = {
    cle: 'sable',
    nom: 'Sable',
    description: 'Sable : le doigt verse du sable, les grains tombent et s\u2019empilent.',
    creer: creer,
    vignette: vignette
  };
})(window);

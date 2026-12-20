/* bulles.js — une plaque de bulles à crever.

   Registre : on agit, ça répond, et ça se compte. C'est le seul des trois
   jouets dont le geste soit discret — un contact, un pop — là où le sable et
   le fluide répondent en continu.

   Le point qui fait tout le plaisir d'une plaque pop-it : les bulles crèvent
   AU PASSAGE DU DOIGT, et pas seulement au contact initial. D'où le traitement
   du segment parcouru depuis l'image précédente, et non du seul point touché.

   Quand la plaque est vide, elle se remplit à nouveau après une pause — en
   silence, sans félicitations. Il n'y a rien à gagner ici. */
(function (global) {
  'use strict';

  var Jouets = global.Jouets = global.Jouets || {};

  var PALETTES = {
    douces: [
      [122, 152, 178], [132, 170, 162], [168, 162, 186],
      [176, 166, 140], [140, 158, 190]
    ],
    vives: [
      [82, 176, 198], [96, 186, 140], [216, 150, 96],
      [186, 128, 198], [96, 150, 220]
    ]
  };

  /* Le caractère de la matière, quand une famille de teintes est imposée.
     Les bulles sont plus retenues que le fluide : le dôme ajoute déjà un
     éclat en haut et une ombre en bas, qui écartent les tons d'eux-mêmes. */
  var CARACTERE = {
    douces: { s: 28, l0: 68, l1: 46 },
    vives:  { s: 56, l0: 66, l1: 44 }
  };

  function palette(profil) {
    return Profil.palette(PALETTES[profil.couleurs] || PALETTES.douces,
                          CARACTERE[profil.couleurs] || CARACTERE.douces);
  }

  var DUREE_POP = 0.26;     /* secondes : la bulle s'affaisse, l'anneau s'ouvre */
  var DUREE_RETOUR = 0.55;  /* secondes : la bulle revient en fondu, jamais d'un coup */
  var PAUSE = 2.6;          /* secondes avant que la plaque se remplisse */

  let prochaineBulle = 0;
  function creer(l, h, profil) {
    var cols = 0, lignes = 0, dx = 0, dy = 0, rayon = 0;
    var bulles = [];
    var couleurs = palette(profil);
    var sprites = [];
    var attente = -1;       /* >= 0 : compte à rebours avant le remplissage */

    function preparerSprites() {
      /* Une bulle par couleur, dessinée une fois pour toutes : construire un
         dégradé radial par bulle et par image coûterait cher pour un résultat
         strictement identique. */
      sprites = couleurs.map(function (rgb) {
        var taille = Math.max(8, Math.ceil(rayon * 2.4));
        var cv = document.createElement('canvas');
        cv.width = taille; cv.height = taille;
        var c2 = cv.getContext('2d');
        var cx = taille / 2, cy = taille / 2, r = taille / 2.4;

        /* La lumière vient d'en haut à gauche, comme sur une vraie plaque :
           c'est ce qui fait lire un dôme plutôt qu'un disque. */
        var deg = c2.createRadialGradient(cx - r * 0.34, cy - r * 0.38, r * 0.1, cx, cy, r);
        const reflet = profil.confort ? 16 : 58;
        deg.addColorStop(0, 'rgba(' + Math.min(255, rgb[0] + reflet) + ',' +
                                      Math.min(255, rgb[1] + reflet) + ',' +
                                      Math.min(255, rgb[2] + reflet) + ',1)');
        deg.addColorStop(0.62, 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')');
        deg.addColorStop(1, 'rgb(' + Math.round(rgb[0] * 0.72) + ',' +
                                     Math.round(rgb[1] * 0.72) + ',' +
                                     Math.round(rgb[2] * 0.72) + ')');
        c2.fillStyle = deg;
        c2.beginPath();
        c2.arc(cx, cy, r, 0, Math.PI * 2);
        c2.fill();
        return cv;
      });
    }

    function redimensionner(nl, nh) {
      /* La taille des bulles suit le petit côté de l'écran, pas sa définition
         en pixels : la plaque a le même aspect partout. */
      var vise = Math.min(nl, nh) / (profil.confort ? 4 : 6.2);
      var nc = Math.max(3, Math.round(nl / vise));
      var nr = Math.max(3, Math.round(nh / vise));

      var ancienne = bulles, ac = cols, ar = lignes;
      cols = nc; lignes = nr;
      dx = nl / cols; dy = nh / lignes;
      rayon = Math.min(dx, dy) * 0.42;

      bulles = new Array(cols * lignes);
      for (var y = 0; y < lignes; y++) {
        for (var x = 0; x < cols; x++) {
          var b = {
            cx: (x + 0.5) * dx,
            cy: (y + 0.5) * dy,
            /* Des bandes en diagonale : la plaque n'est pas monochrome, et
               elle ne ressemble pas non plus à un damier d'aléatoire. */
            teinte: (x + y) % couleurs.length,
            etat: 0,     /* 0 intacte, 1 en train de crever, 2 crevée */
            t: 0,
            retard: 0,
            retour: false
          };
          /* Un changement de taille ne doit pas rendre à la plaque les bulles
             déjà crevées : on reporte l'état au plus proche. */
          if (ancienne && ac > 0 && ar > 0) {
            var sx = Math.min(ac - 1, Math.floor(x * ac / cols));
            var sy = Math.min(ar - 1, Math.floor(y * ar / lignes));
            var a = ancienne[sy * ac + sx];
            if (a) { b.etat = a.etat === 1 ? 2 : a.etat; b.retour = false; b.t = 0; }
          }
          bulles[y * cols + x] = b;
        }
      }
      preparerSprites();
    }

    /* Distance d'un centre au segment parcouru par le doigt. C'est ce calcul,
       et non une comparaison au seul point d'arrivée, qui fait crever les
       bulles au passage. */
    function distanceSegment(ax, ay, bx, by, px, py) {
      var vx = bx - ax, vy = by - ay;
      var wx = px - ax, wy = py - ay;
      var ll = vx * vx + vy * vy;
      var t = ll > 0 ? (wx * vx + wy * vy) / ll : 0;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      var qx = ax + vx * t - px;
      var qy = ay + vy * t - py;
      return Math.sqrt(qx * qx + qy * qy);
    }

    function crever(b) {
      if (profil.confort) {
        const maintenant = performance.now();
        if (maintenant < prochaineBulle) return;
        prochaineBulle = maintenant + 500;
      }
      b.etat = 1;
      b.t = 0;
      Son.pop();
      Son.vibrer(12);
    }

    function parcourir(pointeurs) {
      for (var p = 0; p < pointeurs.length; p++) {
        var pt = pointeurs[p];
        var marge = rayon * 0.85;

        /* On ne teste que les bulles dont la case touche le segment : sur une
           grande plaque, tout parcourir à chaque image pour chaque doigt est
           du travail jeté. */
        var x0 = Math.max(0, Math.floor((Math.min(pt.x, pt.px) - marge) / dx));
        var x1 = Math.min(cols - 1, Math.floor((Math.max(pt.x, pt.px) + marge) / dx));
        var y0 = Math.max(0, Math.floor((Math.min(pt.y, pt.py) - marge) / dy));
        var y1 = Math.min(lignes - 1, Math.floor((Math.max(pt.y, pt.py) + marge) / dy));

        for (var y = y0; y <= y1; y++) {
          for (var x = x0; x <= x1; x++) {
            var b = bulles[y * cols + x];
            if (!b || b.etat !== 0 || b.retour) continue;
            if (distanceSegment(pt.px, pt.py, pt.x, pt.y, b.cx, b.cy) < marge) crever(b);
          }
        }
      }
    }

    function pas(dt, pointeurs) {
      if (pointeurs.length) parcourir(pointeurs);

      var v = profil.vitesse;
      var intactes = 0, enRetour = 0;

      for (var i = 0; i < bulles.length; i++) {
        var b = bulles[i];
        if (b.etat === 1) {
          b.t += dt * v;
          if (b.t >= DUREE_POP) { b.etat = 2; b.t = 0; }
        } else if (b.retour) {
          b.t += dt * v;
          if (b.t >= b.retard + DUREE_RETOUR) { b.etat = 0; b.retour = false; b.t = 0; }
        }
        if (b.retour) enRetour++;
        else if (b.etat === 0) intactes++;
      }

      /* La plaque vide se remplit après une pause — sans un son, sans un mot.
         Ce n'est pas une récompense : c'est seulement qu'il n'y a pas de fin.

         La pause ne part que si plus rien n'est à crever ET que rien n'est en
         train de revenir : sans cette seconde condition, elle se relancerait
         pendant le remplissage, qui laisse un instant la plaque sans aucune
         bulle intacte. */
      if (intactes === 0 && enRetour === 0) {
        if (attente < 0) attente = PAUSE / v;
        attente -= dt;
        if (attente <= 0) {
          attente = -1;
          for (var j = 0; j < bulles.length; j++) {
            var r = bulles[j];
            if (r.etat === 2 && !r.retour) {
              r.retour = true;
              r.t = 0;
              /* Un retard par bulle : la plaque se repeuple comme une marée,
                 pas comme un interrupteur. */
              r.retard = profil.confort ? j * .12 : Math.random() * 1.1;
            }
          }
        }
      } else {
        attente = -1;
      }
    }

    function dessiner(ctx) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

      for (var i = 0; i < bulles.length; i++) {
        var b = bulles[i];

        /* L'empreinte de la bulle crevée. Un gris bleuté translucide, donc
           lisible sur fond sombre comme sur fond clair : la plaque vide doit
           rester une plaque, et non un écran éteint. */
        if (b.etat !== 0 || b.retour) {
          ctx.strokeStyle = 'rgba(138, 152, 170, 0.30)';
          ctx.lineWidth = Math.max(1, rayon * 0.09);
          ctx.beginPath();
          ctx.arc(b.cx, b.cy, rayon * 0.82, 0, Math.PI * 2);
          ctx.stroke();
        }

        var sprite = sprites[b.teinte];
        var echelle = 0, alpha = 0;

        if (b.etat === 0 && !b.retour) {
          echelle = 1; alpha = 1;
        } else if (b.etat === 1) {
          /* Elle s'affaisse et s'efface. Aucun éclat, aucun clignotement :
             une seule transition, dans un seul sens. */
          var k = Math.min(1, b.t / DUREE_POP);
          echelle = 1 - 0.45 * k;
          alpha = 1 - k;

          if (!profil.confort) {
            ctx.strokeStyle = 'rgba(205, 219, 234, ' + (0.34 * (1 - k)).toFixed(3) + ')';
            ctx.lineWidth = Math.max(1, rayon * 0.1);
            ctx.beginPath();
            ctx.arc(b.cx, b.cy, rayon * (0.9 + 0.55 * k), 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (b.retour) {
          var k2 = (b.t - b.retard) / DUREE_RETOUR;
          if (k2 <= 0) continue;
          k2 = Math.min(1, k2);
          echelle = 0.7 + 0.3 * k2;
          alpha = k2;
        } else {
          continue;   /* crevée, et pas encore de retour prévu */
        }

        var taille = sprite.width * echelle;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, b.cx - taille / 2, b.cy - taille / 2, taille, taille);
        ctx.globalAlpha = 1;
      }
    }

    function appui(pt) {
      if (profil.confort) parcourir([pt]);
    }

    function arreter() { /* rien à libérer : ce jouet n'ouvre pas de nappe */ }

    redimensionner(l, h);

    return {
      redimensionner: redimensionner,
      appui: appui,
      pas: pas,
      dessiner: dessiner,
      arreter: arreter
    };
  }

  function vignette(ctx, l, h, profil) {
    var p = palette(profil);
    ctx.clearRect(0, 0, l, h);

    var n = 3;
    var pas = Math.min(l, h) / n;
    var r = pas * 0.34;
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var cx = (x + 0.5) * pas + (l - pas * n) / 2;
        var cy = (y + 0.5) * pas + (h - pas * n) / 2;
        /* Deux empreintes parmi neuf : la vignette dit à la fois ce qu'est la
           plaque et ce qui lui arrive. */
        if ((x === 1 && y === 0) || (x === 0 && y === 2)) {
          ctx.strokeStyle = 'rgba(138, 152, 170, 0.5)';
          ctx.lineWidth = Math.max(1, r * 0.22);
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          var rgb = p[(x + y) % p.length];
          ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  Jouets.bulles = {
    cle: 'bulles',
    nom: 'Bulles',
    description: 'Bulles : une plaque de bulles à éclater au passage du doigt.',
    creer: creer,
    vignette: vignette
  };
})(window);

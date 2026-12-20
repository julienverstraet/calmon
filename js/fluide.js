/* fluide.js — le doigt traîne de la couleur, elle tourbillonne et se repose.

   Registre : le mouvement pur. Rien ne s'accumule, rien ne reste — c'est
   exactement l'inverse du sable, et c'est pourquoi les deux cohabitent.

   Volontairement simple, comme le dit le cahier des charges : des taches
   molles déposées le long du geste, qui dérivent avec un peu de turbulence et
   s'effacent. Ça donne l'essentiel pour une fraction du code d'un vrai
   solveur. Ne passer aux « stable fluids » de Jos Stam — deux cents lignes sur
   une grille de 128 × 128 — que si cette version paraît pauvre à l'usage. Pas
   avant.

   La traînée vit sur un canvas à part, qui s'efface un peu à chaque image.
   C'est ce qui permet au jouet d'ignorer le thème : on retire de l'opacité,
   on ne repeint pas un fond. */
(function (global) {
  'use strict';

  var Jouets = global.Jouets = global.Jouets || {};

  var PALETTES = {
    douces: [
      [118, 164, 188], [126, 178, 160], [152, 150, 186],
      [186, 164, 146], [130, 152, 196]
    ],
    vives: [
      [66, 178, 206], [86, 196, 150], [226, 148, 92],
      [192, 118, 196], [86, 142, 226]
    ]
  };

  /* Le caractère de la matière, quand une famille de teintes est imposée.
     Le fluide porte la saturation la plus haute des trois : ses taches se
     posent à huit centièmes d'opacité, donc la couleur arrive déjà très
     diluée à l'écran. */
  var CARACTERE = {
    douces: { s: 34, l0: 72, l1: 48 },
    vives:  { s: 64, l0: 70, l1: 46 }
  };

  function palette(profil) {
    return Profil.palette(PALETTES[profil.couleurs] || PALETTES.douces,
                          CARACTERE[profil.couleurs] || CARACTERE.douces);
  }

  var MAX_TACHES = 420;

  function creer(l, h, profil) {
    var taches = [];
    var couleurs = palette(profil);
    var sprites = [];
    var trainee = null, ctxTrainee = null;
    var largeur = 0, hauteur = 0;
    var temps = 0;
    var repos = 0;          /* secondes sans rien à dessiner */
    var nappe = null;
    var teinte = 0;

    function preparerSprites() {
      /* Un disque mou par couleur, dessiné une fois : un dégradé radial par
         tache et par image, à quatre cents taches, serait le poste de dépense
         le plus lourd du jouet pour un résultat identique. */
      sprites = couleurs.map(function (rgb) {
        var taille = 128;
        var cv = document.createElement('canvas');
        cv.width = taille; cv.height = taille;
        var c2 = cv.getContext('2d');
        var deg = c2.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
        var base = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
        deg.addColorStop(0, 'rgba(' + base + ',1)');
        deg.addColorStop(0.45, 'rgba(' + base + ',0.55)');
        deg.addColorStop(1, 'rgba(' + base + ',0)');
        c2.fillStyle = deg;
        c2.fillRect(0, 0, taille, taille);
        return cv;
      });
    }

    function redimensionner(nl, nh) {
      if (nl === largeur && nh === hauteur) return;
      largeur = nl; hauteur = nh;
      trainee = document.createElement('canvas');
      trainee.width = Math.max(1, nl);
      trainee.height = Math.max(1, nh);
      ctxTrainee = trainee.getContext('2d');
      /* Le changement de taille efface la traînée : il n'y a rien à sauver
         ici, puisque ce jouet est fait de choses qui s'effacent. */
      taches.length = 0;
    }

    /* Un champ de dérive lent, construit de quelques sinus : assez pour que
       deux gestes identiques ne donnent jamais la même image, et beaucoup
       moins cher qu'un vrai solveur. */
    function derive(x, y, t) {
      var s = 0.0032;
      return {
        x: Math.sin(x * s * 0.8 + t * 0.21) + Math.cos(y * s * 1.3 - t * 0.17),
        y: Math.cos(x * s * 1.1 - t * 0.15) + Math.sin(y * s * 0.9 - t * 0.23)
      };
    }

    let credit = 0, depart = 0;
    function semer(pointeurs, dt) {
      credit += profil.confort ? dt * 48 : 0;
      const budget = Math.floor(credit);
      credit -= budget;
      var base = Math.min(largeur, hauteur);

      for (var p = 0; p < pointeurs.length; p++) {
        var pt = pointeurs[(p + depart) % pointeurs.length];
        var dx = pt.x - pt.px, dy = pt.y - pt.py;
        var dist = Math.sqrt(dx * dx + dy * dy);

        /* Le long du geste, et pas seulement sous le doigt : un geste rapide
           doit laisser une traînée continue. Et même à l'arrêt, le doigt posé
           continue de déposer — sinon le jouet s'éteint sous la main
           immobile. */
        var nb = Math.min(14, 1 + Math.floor(dist / (base * 0.035)));

        if (profil.confort) {
          nb = Math.ceil((budget - p) / pointeurs.length);
          if (p === pointeurs.length - 1) depart = (depart + budget) % pointeurs.length;
          if (nb <= 0) continue;
        }
        for (var i = 0; i < nb; i++) {
          if (profil.confort && taches.length >= 96) taches.shift();
          if (taches.length >= MAX_TACHES) taches.shift();
          var t = nb > 1 ? i / (nb - 1) : 1;
          var vitessePointeur = dist / Math.max(dt, 1 / 240);

          const facteur = profil.confort ? Math.min(.075, base * .23 / Math.max(1,vitessePointeur)) : .16;
          taches.push({
            x: pt.px + dx * t,
            y: pt.py + dy * t,
            /* La couleur suit le geste et non le hasard : la tache part dans
               le sens du doigt, à une fraction de sa vitesse. */
            vx: (dx / Math.max(dt, 1 / 240)) * facteur + (Math.random() - 0.5) * base * 0.12,
            vy: (dy / Math.max(dt, 1 / 240)) * facteur + (Math.random() - 0.5) * base * 0.12,
            r: base * (0.035 + Math.random() * 0.045),
            teinte: teinte,
            vie: 1,
            /* Les gestes vifs font des taches plus courtes : la matière
               s'étire au lieu de s'étaler. */
            duree: 2.4 + Math.random() * 1.6 - Math.min(1, vitessePointeur / (base * 4))
          });
        }

        /* La teinte dérive lentement d'un geste à l'autre : deux couleurs
           voisines se mêlent, au lieu d'un arc-en-ciel à chaque contact. */
        if (Math.random() < 0.02 + dist / (base * 12)) {
          teinte = (teinte + 1) % couleurs.length;
        }
      }
    }

    function pas(dt, pointeurs) {
      temps += dt;
      var v = profil.vitesse;

      if (pointeurs.length) semer(pointeurs, dt);

      var frein = Math.exp(-dt * 1.7 * v);
      var force = Math.min(largeur, hauteur) * 0.5 * v;

      for (var i = taches.length - 1; i >= 0; i--) {
        var o = taches[i];
        var d = derive(o.x, o.y, temps * v);
        o.vx = o.vx * frein + d.x * force * dt;
        o.vy = o.vy * frein + d.y * force * dt;
        o.x += o.vx * dt * v;
        o.y += o.vy * dt * v;
        o.r += o.r * dt * (profil.confort ? .10 : .22);            /* la tache s'étale en vieillissant */
        o.vie -= dt / Math.max(0.6, o.duree) * v;
        if (o.vie <= 0) taches.splice(i, 1);
      }

      /* ---- Le son ----
         Très peu : un souffle très bas qui suit la vitesse du geste. C'est le
         jouet le plus susceptible d'être meilleur en silence — à essayer à
         l'usage, et à retirer sans regret si c'est le cas. */
      if (Son.actif()) {
        var allure = 0;
        for (var k = 0; k < pointeurs.length; k++) {
          var ax = pointeurs[k].x - pointeurs[k].px;
          var ay = pointeurs[k].y - pointeurs[k].py;
          allure += Math.sqrt(ax * ax + ay * ay) / Math.max(dt, 1 / 240);
        }
        if (!nappe && (pointeurs.length || taches.length)) nappe = Son.nappe(520, 0.30);
        if (nappe) nappe.viser(Math.min(1, allure / (Math.min(largeur, hauteur) * 2.2)));
      } else if (nappe) {
        nappe.viser(0);
      }

      repos = (taches.length || pointeurs.length) ? 0 : repos + dt;

      /* ---- La traînée ----
         Elle appartient au pas, et non au dessin : c'est l'état du jouet, et
         c'est ici qu'on a le temps écoulé. Le fondu est calculé par seconde —
         une valeur fixe par image effacerait la traînée deux fois plus vite
         sur un écran à 120 Hz que sur un écran à 60.

         On retire de l'opacité, on ne repeint pas un fond : la traînée
         s'efface vers le transparent, donc le jouet n'a jamais à connaître la
         couleur du thème. */
      var efface = Math.min(0.5, 1 - Math.exp(-dt * v));
      ctxTrainee.globalCompositeOperation = 'destination-out';
      ctxTrainee.fillStyle = 'rgba(0,0,0,' + efface.toFixed(4) + ')';
      ctxTrainee.fillRect(0, 0, largeur, hauteur);
      ctxTrainee.globalCompositeOperation = 'source-over';

      for (var j = 0; j < taches.length; j++) {
        var b = taches[j];
        var taille = b.r * 2;
        /* Faible, et multipliée par la vie : c'est l'accumulation image après
           image qui fait la couleur, pas une tache opaque posée d'un coup.
           Mesuré à l'usage : au-delà de six centièmes, un geste un peu long
           sature et la couleur devient une pâte opaque au lieu de rester un
           voile. */
        ctxTrainee.globalAlpha = (profil.confort ? Math.min(.035,dt * 1.4) : .055) * Math.min(1, b.vie * 1.6);
        ctxTrainee.drawImage(sprites[b.teinte], b.x - b.r, b.y - b.r, taille, taille);
      }
      ctxTrainee.globalAlpha = 1;

      /* Après quelques secondes sans rien, un effacement net : le retrait
         d'opacité laisse, à cause de l'arrondi sur huit bits, un résidu d'un
         deux-cent-cinquante-cinquième qui ne partirait jamais seul. */
      if (repos > 4) {
        ctxTrainee.clearRect(0, 0, largeur, hauteur);
        repos = 0;
      }
    }

    function dessiner(ctx) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      if (profil.confort) ctx.globalAlpha = Math.min(1, Math.max(0,4-repos));
      ctx.drawImage(trainee, 0, 0);
      ctx.globalAlpha = 1;
    }

    function arreter() {
      if (nappe) { nappe.arreter(); nappe = null; }
    }

    preparerSprites();
    redimensionner(l, h);

    return {
      redimensionner: redimensionner,
      pas: pas,
      dessiner: dessiner,
      arreter: arreter
    };
  }

  function vignette(ctx, l, h, profil) {
    var p = palette(profil);
    ctx.clearRect(0, 0, l, h);

    /* Une volute : quelques taches molles le long d'une spirale. À 34 pixels
       de côté, des taches discrètes ne se voient pas — la vignette doit
       remplir sa tuile pour se distinguer des deux autres d'un coup d'œil. */
    var n = 6;
    var cote = Math.min(l, h);
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var a = -0.4 + t * 4.6;
      var rayon = cote * (0.22 + t * 0.14);
      var x = l * 0.5 + Math.cos(a) * cote * (0.3 - t * 0.16);
      var y = h * 0.5 + Math.sin(a) * cote * (0.3 - t * 0.16);
      var rgb = p[i % p.length];

      var deg = ctx.createRadialGradient(x, y, 0, x, y, rayon);
      deg.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',1)');
      deg.addColorStop(0.5, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.55)');
      deg.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
      ctx.fillStyle = deg;
      ctx.beginPath();
      ctx.arc(x, y, rayon, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  Jouets.fluide = {
    cle: 'fluide',
    nom: 'Fluide',
    description: 'Fluide : le doigt traîne de la couleur, elle tourbillonne et s\u2019efface.',
    creer: creer,
    vignette: vignette
  };
})(window);

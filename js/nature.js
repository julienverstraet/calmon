/* Deux matières dessinées au doigt. Le paysage est immobile au repos. */
(function () {
  'use strict';
  const tour = 2 * Math.PI;
  function palette(p) {
    const vif = p.couleurs === 'vives';
    return Profil.palette(vif
      ? [[76,201,211],[103,156,244],[227,149,209],[255,186,110],[121,213,167]]
      : [[134,196,203],[128,157,200],[186,157,193],[237,197,158],[146,192,171]],
      {s:vif ? 67 : 35, l0:74, l1:51}).map(c => 'rgb(' + c.join(',') + ')');
  }

  function disque(c,x,y,r) {
    c.beginPath();
    c.arc(x,y,r,0,tour);
    c.fill();
  }

  function motif(c,fleur,x,y,r,p,i,a) {
    c.save();
    c.translate(x,y);
    c.fillStyle = c.strokeStyle = p[i%5];
    if (fleur) {
      c.rotate(i*2.4);
      for (let k=0;k<8;k++) {
        c.rotate(tour/8);
        c.globalAlpha = a*.62;
        c.beginPath();
        c.ellipse(0,-r*.55,r*.235,r*.45,0,0,tour);
        c.fill();
      }
      c.globalAlpha=a;
      c.fillStyle=p[(i+3)%5];
      disque(c,0,0,r*.21);
    } else {
      c.lineWidth=Math.max(1.6,r*.035);
      for (let k=1;k<=2;k++) {
        c.globalAlpha=a*(1.15-k*.19);
        c.beginPath();
        c.ellipse(0,0,r*k/2,r*k*.33,0,0,tour);
        c.stroke();
      }
      c.globalAlpha=a*.85;
      disque(c,0,0,r*.085);
    }
    c.restore();
  }

  function paysage(c,w,h,p,niveau,confort) {
    const s=Math.min(w,h), y=h*(.47-.19*niveau);
    c.save();
    const ciel=c.createLinearGradient(0,0,0,y);
    ciel.addColorStop(0,p[1]); ciel.addColorStop(.68,p[2]); ciel.addColorStop(1,p[3]);
    c.globalAlpha=.27;
    c.fillStyle=ciel; c.fillRect(0,0,w,y);
    c.fillStyle=p[3];
    for (let i=3;i>0;i--) {
      c.globalAlpha=i===1 ? .95 : .09;
      disque(c,w*.65,h*.145,s*.060*i);
    }
    // Crêtes successives et reflets du soleil.
    for(let i=0;i<3;i++) {
      c.fillStyle=p[2-i]; c.globalAlpha=.23+i*.06;
      c.beginPath(); c.moveTo(0,y);
      for(let j=0;j<=96;j++) {
        const u=j/96;
        const relief=.45+.21*Math.cos(u*8+i*2)+.18*Math.sin(u*16+i)+.09*Math.sin(u*31+i);
        c.lineTo(w*u,y-s*(.21-i*.054)*(1-.55*niveau)*relief);
      }
      c.lineTo(w,y); c.fill();
    }
    const eau=c.createLinearGradient(0,y,0,h);
    eau.addColorStop(0,p[0]); eau.addColorStop(1,p[1]);
    c.fillStyle=eau; c.globalAlpha=.25; c.fillRect(0,y,w,h-y);
    c.lineCap='round';
    if (confort) {
      // Un reflet diffus à la place des lignes répétées.
      c.globalAlpha=.16; c.fillStyle=p[3];
      c.beginPath(); c.ellipse(w*.65,y+h*.06,s*.055,h*.06,0,0,tour); c.fill();
    } else for(let i=0;i<44;i++) {
      const t=i/44, x=w*.65+Math.sin(i*73)*s*(.02+.1*t);
      c.globalAlpha=.62*(1-t); c.strokeStyle=p[3]; c.lineWidth=s*.004;
      c.beginPath(); c.moveTo(x-s*.04,y+t*h*.36);
      c.lineTo(x+s*(.02+.045*Math.cos(i*13)),y+t*h*.36); c.stroke();
    }
    c.restore();
  }

  // Tous les doigts, la marée et les deux jeux partagent la même horloge.
  // Une place occupée reste réservée jusqu'à la fin du fondu.
  let prochain = 0;
  function creer(w,h,profil,fleur) {
    const p=palette(profil), formes=[];
    const limite = fleur ? 7 : 5; // La fleur centrale fixe compte dans les huit.
    let numero=0, niveau=0, cible=0, sale=true;
    function poser(x,y) {
      const maintenant=performance.now();
      if (maintenant < prochain || formes.length >= limite) return false;
      prochain=maintenant+500;
      formes.push({x:x/w,y:y/h,i:numero++,age:0});
      sale=true;
      Son.note([220,247,294,330,370][Math.min(4,Math.max(0,Math.floor(x/w*5)))]);
      return true;
    }

    return {
      maree(haute) {
        cible=haute ? 1 : 0;
        poser(w*.65,h*(haute ? .38 : .57));
      },
      appui(pt) {
        const accepte = poser(pt.x,pt.y);
        if (accepte || pt.ax === undefined) { pt.ax=pt.x; pt.ay=pt.y; }
        return accepte;
      },
      pas(dt,pts) {
        const d=dt*profil.vitesse;
        if(niveau!==cible) {
          niveau+=Math.sign(cible-niveau)*Math.min(Math.abs(cible-niveau),d*.58);
          sale=true;
        }
        for(const pt of pts) {
          if(Math.hypot(pt.x-pt.ax,pt.y-pt.ay)>Math.min(w,h)*.15) this.appui(pt);
        }
        if(formes.length) sale=true;
        // La durée reste compatible avec la limite même en mouvement lent.
        const duree = (fleur ? 3.5 : 2.5) / Math.max(1, profil.vitesse);
        for(const f of formes) f.age+=dt/duree;
        while(formes.length && formes[0].age>=1) formes.shift();
      },
      dessiner(c) {
        if(!sale) return;
        sale=false;
        c.clearRect(0,0,w,h);
        if(!fleur) paysage(c,w,h,p,niveau,profil.confort);
        else motif(c,true,w*.5,h*.5,Math.min(w,h)*.13,p,0,.40);
        for(const f of formes) {
          const t=f.age;
          const ampleur=profil.confort ? .68 : 1;
          const r=Math.min(w,h)*(.035+ampleur*(fleur ? .098*(1-Math.pow(1-t,4)) : .32*t*(2-t)));
          const k=Math.min(1,t*5,(1-t)*2.5);
          motif(c,fleur,f.x*w,f.y*h,r,p,f.i,k*k*(3-2*k));
        }
      },
      redimensionner(l,k) {w=l;h=k;sale=true;},
      arreter() {}
    };
  }
  for(const fleur of [false,true]) {
    const cle=fleur?'jardin':'ondes';
    window.Jouets[cle]={
      cle,nom:fleur?'Jardin':'Ondes',
      description:fleur?'Touche pour faire éclore une fleur. Glisse pour tracer un jardin.':'Touche le lac pour créer des cercles. Change la hauteur de l’eau avec Marée haute.',
      creer:(w,h,p)=>creer(w,h,p,fleur),
      vignette(c,w,h,p) {
        c.clearRect(0,0,w,h);
        motif(c,fleur,w/2,h/2,w*.43,palette(p),fleur?2:0,1);
      }
    };
  }
})();

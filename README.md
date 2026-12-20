# Calm'On

**Cinq jouets à toucher** : du sable qui tombe, des bulles qu'on éclate, de la
couleur qui tourbillonne. C'est agréable, c'est apaisant, et ça peut aussi
n'être qu'amusant — sans publicité, sans score, et sans rien demander en
retour.

→ <https://julienverstraet.github.io/calmon/>

Quatrième application de la suite **Com'Pass**, après
[Pictool](https://julienverstraet.github.io/pictool/) (fabriquer et imprimer
des supports visuels), [Com'On](https://julienverstraet.github.io/comon/)
(parler avec des pictogrammes) et
[Time'On](https://julienverstraet.github.io/timeon/) (montrer le temps qui
reste).

> Calm'On est **un outil parmi d'autres, et non un remplacement des supports
> sensoriels physiques.** Pour beaucoup de gens, ce qui régule passe par la
> pression profonde, le poids, la texture, le mouvement du corps : rien de
> tout cela ne tient dans un écran.

## Les cinq jeux

Cinq jouets, et non trente liens. Les « jeux satisfaisants » en ligne vivent
sur des catalogues avec publicité, achats intégrés et traceurs ; une vidéo
intégrée apporte en plus sa colonne de recommandations. Devant quelqu'un de
vulnérable, c'est exactement ce qu'on ne veut pas. Et un lien meurt, donc un
répertoire se maintient — c'est un engagement tous les mois, pas une
application qu'on pose.

Chaque jeu propose une expérience sensorielle différente.

| | Geste | Registre |
|---|---|---|
| **Le sable** | continu | on construit : la matière s'accumule, le tas reste |
| **Les bulles** | discret | on agit, ça répond, et ça se compte |
| **Le fluide** | continu | rien ne s'accumule : le mouvement pur, qui s'efface |
| **Ondes** | toucher ou glisser | des cercles se propagent sur un lac, la marée monte ou descend |
| **Jardin** | toucher ou glisser | des fleurs s’ouvrent puis disparaissent |

**Le sable.** Le doigt verse, les grains tombent et s'empilent. Quand l'écran
se remplit, la rangée du bas se met à laisser filer du sable : un jouet plein
serait un jouet mort, et il n'y a ici ni bouton pour tout effacer, ni fin.

**Les bulles.** Elles éclatent **au passage du doigt**, et pas seulement au
contact initial — c'est tout le plaisir d'une plaque pop-it. Quand la plaque
est vide, elle se remplit à nouveau après une pause, **en silence, sans
félicitations**.

**Le fluide.** Le doigt traîne de la couleur, elle tourbillonne et se repose.

Dans les cinq, sans exception :

- **aucun score, aucun chronomètre, aucune série, aucune félicitation** — rien
  qui transforme le fait de se calmer en performance ;
- **aucun échec possible, aucune fin** : on ne peut pas perdre, et ça ne
  s'arrête jamais tout seul ;
- **aucune consigne.** Le jouet ne demande rien ; il répond.

À l'ouverture, on arrive **directement dans le dernier jouet utilisé** : en
moment de crise, personne ne navigue dans un menu. Le sélecteur reste au même
endroit dans les cinq jeux, loin de la zone de jeu.

## Les réglages

Un seul panneau commande les cinq jeux. Ouvrir les réglages met le jeu en pause.

**Confort visuel** est actif par défaut, y compris au premier lancement après la mise à jour. La vitesse lente et les couleurs douces remplacent temporairement les deux commandes manuelles. Désactiver le mode rétablit les préférences précédentes. La teinte, le son et le retour tactile restent indépendants. Vérifier ces deux derniers réglages avant de confier l’appareil.

**Verrouiller les réglages** bloque les modifications du profil et du thème. Pour y accéder de nouveau, choisir « Déverrouiller », puis « Confirmer ». Cette protection contre les gestes involontaires est mémorisée si le navigateur autorise le stockage local. Les jeux restent accessibles.

- **Intensité** — lent, moyen, vif. C'est le réglage le plus important : le
  même jouet à demi-vitesse est une autre expérience.
- **Son** — **éteint par défaut**, puis doux ou moyen. Avec un bouton d'essai :
  on règle le niveau avant de tendre l'appareil, jamais pendant.
- **Vibration** — désactivée par défaut. Sur les appareils tactiles compatibles, le contact ou une bulle déclenche une impulsion, espacée de la précédente de 160 ms au minimum.
- **Couleurs** — douces ou vives.
- **Teinte** — toutes, ou une famille imposée : bleu, vert, jaune, orange,
  rose, violet, gris. Ce n'est pas un sélecteur de couleur — doser une
  couleur au curseur serait un travail, pas un réglage. C'est une famille à
  imposer : une couleur peut compter énormément pour quelqu'un, au point de
  décider si l'objet lui est utilisable ou non. « Toutes » laisse à chaque
  jouet sa palette d'origine ; une famille choisie, et les cinq jeux
  n'emploient plus que cinq nuances de celle-là — le dessin ne change pas,
  seule la teinte change. L'aperçu dans le panneau montre le résultat avant
  de refermer.

## Sécurité sensorielle

Ces choix réduisent les sollicitations visuelles. Ils ne constituent ni un test clinique ni une garantie contre les crises photosensibles. Aucune mesure de conformité des flashs n’a été réalisée.

- Dans les deux modes, Ondes et Jardin partagent un délai minimal de 500 ms entre créations, y compris à plusieurs doigts et avec la marée. Les formes entrent et sortent en fondu. Le lac accueille cinq ondes de deux anneaux au maximum. Le jardin compte une fleur fixe et sept fleurs temporaires au maximum.
- En mode confort, le dessin est limité à 62 % d’opacité sur un fond adouci. Ce réglage ne pilote pas la luminosité de l’écran. Le lac a un reflet diffus et le mouvement des formes est réduit.
- Les bulles sont plus grandes, sans anneau d’éclatement, avec un intervalle minimal de 500 ms entre deux éclatements en mode confort. Le sable et le fluide partagent le débit de matière entre les doigts, avec une limite de 96 taches pour le fluide.
- **Le plafond sonore est dans le code, pas dans le réglage.** Un limiteur en
  dernier nœud — le danger n'est pas un son, c'est la somme de plusieurs —,
  un gain maximal fixé au quart de la pleine échelle, six voix au plus, une
  attaque d'au moins dix millisecondes pour qu'aucune enveloppe ne claque, un
  filtre passe-bas, et une légère variation de hauteur à chaque déclenchement.
  Le réglage « moyen » est un cran **sous** ce plafond.
- **Aucun son au chargement de la page**, et aucun son soudain en cours de
  route. Le contexte audio n'est même pas créé tant que le son est éteint.
- **`prefers-reduced-motion`** fait démarrer le profil sur « lent » au lieu de
  désactiver les jouets : toute l'application est mouvement, la préférence ne
  peut pas vouloir dire « enlève le mouvement ». Elle coupe en revanche les
  transitions d'interface.

**Et la limite qu'il faut dire honnêtement :** une page web ne commande pas le
volume de l'appareil. Le plafond borne le **signal**, pas le niveau sonore à
l'oreille — casque branché et téléphone à fond, « doux » peut rester fort.
C'est une précaution réelle, **pas une garantie**. D'où le bouton d'essai, et
d'où le son éteint par défaut.

## Vie privée

- **Rien à installer** : une page, ouverte dans un navigateur.
- **Aucun compte**, aucun identifiant, aucune inscription.
- **Aucune donnée ne sort de l'appareil** : pas de traceur, pas de mesure
  d'audience, pas de serveur.
- **Aucune publicité.**
- **Aucune dépendance extérieure, du tout.** Pas d'API, pas de police
  distante, pas de CDN, aucun fichier audio : tous les sons sont synthétisés
  et toutes les images sont dessinées par les jouets eux-mêmes. C'est la
  première application de la suite qui fonctionne vraiment hors ligne.

Trois choses sont gardées dans le `localStorage` du navigateur, et nulle part
ailleurs : les réglages, le dernier jouet utilisé, le thème. **Aucun
historique d'usage, aucune humeur, aucune statistique** — ce n'est pas un
outil clinique et il ne mesure rien. Effacer les données du site dans le
navigateur les retire toutes.

## Plein écran

Faire disparaître le navigateur change beaucoup l'expérience. Le bouton est
donc là — **sauf là où il ne marcherait pas** : sur iPhone, Safari n'autorise
le plein écran que pour les vidéos, et le bouton est alors masqué plutôt
qu'offert sans effet. Le chemin de remplacement y est **« ajouter à l'écran
d'accueil »** : en mode autonome, la page s'ouvre sans aucun habillage de
navigateur. Ce n'est pas une installation — rien ne passe par un magasin, et
l'application marche à l'identique sans ce raccourci.

Sur iPhone compatible, active « Retour tactile · Ondes » et touche directement l’interrupteur « Marée haute ». Le déclic dépend du système et reste à vérifier sur appareil. Safari ne permet pas de commander le vibreur au passage du doigt sur le dessin.

## Accessibilité

- Les cinq jeux sont jouables **au doigt, au stylet et à la souris**, à un
  doigt comme à deux. Pas au clavier : le geste est l'objet même.
- Le canvas porte un nom qui dit ce qu'il est ; il ne prétend pas être
  navigable, parce qu'il n'y a rien à y lire.
- Le sélecteur et les réglages sont du vrai HTML : boutons, focus visible,
  noms explicites, cibles d'au moins 44 × 44 px.
- **Chaque réglage porte une image autant qu'un mot** — une icône pour
  l'intensité, le son et la vibration, une pastille de couleur pour la
  teinte, et les vignettes des cinq jeux en aperçu : le panneau peut se
  lire sans savoir lire. Et le réglage retenu porte une coche, pas seulement
  une bordure d'une autre couleur.
- Jamais de sens porté par la couleur seule.
- **Pas de zoom par double tape, et le pincement conservé.** Sur un iPhone,
  deux tapes rapprochées grossissent l'écran autour du point touché — or ici
  on tapote, et un réglage se corrige souvent dans la foulée.
  `touch-action: manipulation` retire ce seul geste. Ce n'est pas
  `user-scalable=no`, qui interdirait aussi le zoom à deux doigts : celui-là
  reste, et c'est celui sur lequel on compte pour grossir. La même règle est
  dans les cinq applications.
- **Le panneau des réglages tient dans la zone sûre**, et non dans l'écran :
  « cent pour cent de la hauteur » comprend ce qu'il y a derrière l'encoche et
  derrière la barre d'accueil d'un iPhone, et le panneau passait dessous des
  deux côtés.

## Les fichiers

| | |
|---|---|
| `index.html` | l'en-tête, le sélecteur, le canvas et le panneau de réglages |
| `css/app.css` | la feuille de style, thème sombre d'abord |
| `js/memoire.js` | ce qui est gardé sur l'appareil, et rien ailleurs |
| `js/son.js` | le son et la vibration, et les plafonds qui les bornent |
| `js/profil.js` | le profil commun et son verrouillage |
| `js/nature.js` | Ondes et Jardin |
| `js/sable.js` | le sable qui tombe et s'empile |
| `js/bulles.js` | la plaque de bulles |
| `js/fluide.js` | la couleur qui tourbillonne |
| `js/app.js` | le canvas, les doigts, la boucle, et ce qui relie les jouets |

Aucune étape de construction, aucun cadriciel, aucune dépendance. Du
JavaScript simple, un fichier par sujet.

**Ajouter un jeu coûte un fichier.** `app.js` tient le canvas, les
pointeurs, la boucle et le sélecteur ; un jouet se déclare dans le registre
`Jouets` avec `creer()` et `vignette()`, et n'a rien d'autre à savoir. Le
contrat exact est documenté en tête de `js/app.js`.

Pour essayer en local dans les mêmes conditions qu'une mise en ligne :

```
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

puis ouvrir <http://localhost:8103/>. L'application fonctionne aussi en
ouvrant `index.html` directement — seul le manifeste, donc « ajouter à
l'écran d'accueil », a besoin d'un vrai serveur.

## Mise en ligne

`git push` sur `main` : GitHub Pages publie tout seul.

**À ne pas oublier** : GitHub Pages sert les fichiers avec
`Cache-Control: max-age=600`. Sans numéro de version, une mise en ligne
s'affiche cassée pendant dix minutes pour qui a déjà visité le site. Donc
`?v=N` sur la feuille de style **et sur tous les scripts**, le même numéro
partout, incrémenté d'un coup à chaque mise en ligne.

## Licence

Le code de ce dépôt est sous licence **MIT**, au nom de Julien Verstraet — voir
[LICENSE](LICENSE). N'importe qui peut l'utiliser, l'héberger, le modifier et le
redistribuer, sans rien demander ni rien devoir ; en contrepartie il est fourni
sans garantie.

Calm'On ne dépend de **rien d'extérieur** : aucun pictogramme, aucune
bibliothèque tierce, aucune police téléchargée, aucun appel réseau une fois la
page chargée. Tout le dépôt est couvert par cette seule licence.

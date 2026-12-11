/* Calque : fonctionnement hors ligne.
   Réseau d'abord pour les fichiers du site (les mises à jour arrivent dès qu'il y a internet),
   copie locale sinon. Tous les modules de js/ sont mis en cache à l'installation : l'application marche hors ligne.
   À chaque ajout de fichier : l'ajouter à CORE et changer le nom du cache (un test le vérifie). */
const CACHE = 'calque-v73';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './js/affectation.js', './js/aide.js', './js/onglets.js',
  './js/assistant.js', './js/assistantui.js',
  './js/bibliotheque.js', './js/biblioui.js', './js/boites.js', './js/raccchantier.js', './js/cablage.js', './js/cablerui.js', './js/calcul.js', './js/calculsui.js', './js/calques.js', './js/calquesui.js', './js/circuitsui.js', './js/catalogue.js', './js/chantier.js', './js/chantierui.js', './js/cheminement.js', './js/composants.js', './js/compositions.js', './js/compositionsui.js', './js/demarrage.js', './js/documents.js', './js/dossierui.js', './js/dxf.js', './js/dxfimport.js', './js/dxfmurs.js', './js/eclairage.js', './js/eclairageui.js', './js/equipement.js', './js/equipementui.js', './js/elecdonnees.js', './js/electricite.js', './js/evenements.js', './js/exemple.js', './js/export.js', './js/fiche.js', './js/fond.js', './js/formules.js', './js/fondtraits.js', './js/fondcalc.js', './js/geometrie.js', './js/historique.js', './js/ifcimport.js', './js/ifcui.js', './js/interaction.js', './js/interface.js', './js/incidents.js', './js/integrite.js', './js/integration.js', './js/integrationui.js', './js/itineraire.js', './js/journalui.js', './js/lecture.js', './js/mabiblio.js', './js/main.js', './js/materiel.js', './js/metres.js', './js/mesure.js', './js/miseajour.js', './js/multi.js', './js/mutations.js', './js/nomenclature.js', './js/normes.js', './js/notechauffage.js', './js/noyau.js', './js/pc.js', './js/pdf.js', './js/quantitatif.js', './js/quantitatifui.js', './js/photometrie.js', './js/photos.js', './js/regles.js', './js/reglesui.js', './js/rendu2d.js', './js/reseaux.js', './js/rappelui.js', './js/routeui.js', './js/sauvegarde.js', './js/schema.js', './js/schemaauto.js', './js/schemacablage.js', './js/schemaqet.js', './js/schemabiblio.js', './js/bibelec.js', './js/bibelecfiches.js', './js/elecverif.js', './js/referentiels.js', './js/qetindex.js', './js/schemasymboles.js', './js/schemaui.js', './js/simulation.js', './js/stockage.js', './js/svgexport.js', './js/svgpdf.js', './js/symboles.js', './js/tableau.js', './js/technique.js', './js/thermique.js', './js/thermiqueui.js', './js/variantes.js', './js/variantesui.js', './js/vdi.js', './js/toits.js', './js/toitsui.js', './js/ecs.js', './js/ecsui.js', './js/knx.js', './js/knxui.js', './js/ossature.js', './js/piscine.js', './js/volets.js', './js/vue3d.js',
  /* dessins des symboles QElectroTech (chargés à la demande, gardés pour le hors ligne) */
  './js/qet/a100.js', './js/qet/a110.js', './js/qet/a114.js', './js/qet/a120.js', './js/qet/a130.js', './js/qet/a140.js', './js/qet/a200.js', './js/qet/a310.js', './js/qet/a330.js', './js/qet/a340.js', './js/qet/a380.js', './js/qet/a390.js', './js/qet/a391.js', './js/qet/a392.js', './js/qet/a395.js', './js/qet/a450.js', './js/qet/a500.js', './js/qet/i02.js', './js/qet/i03.js', './js/qet/i04.js', './js/qet/i05.js', './js/qet/i06.js', './js/qet/i07.js', './js/qet/i08.js', './js/qet/i11.js', './js/qet/u140.js', './js/qet/u200.js', './js/qet/u330.js', './js/qet/u340.js', './js/qet/u392.js', './js/qet/u395.js', './js/qet/u500.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(
      Promise.race([fetch(req, { cache: 'no-cache' }), timeout(5000)])
        .then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
  } else if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); return res; })));
  }
});

/* Calque — module « elecverif » : contrôles des raccordements des schémas électriques (onglet « Schémas »).
   Sans écran (testable avec Node). Constats de Calque sur le schéma DESSINÉ, jamais une vérification réglementaire.
   Les tensions viennent des étiquettes de potentiel (L, L1…L3, N, PE, 24V, 0V…) et des valeurs SAISIES sur les symboles
   (fiches des composants, bibelec.js) : rien n'est deviné. Entre une phase et le neutre, Calque suppose le réseau
   230/400 V et le dit dans le message.
   Contrôles :
   - court-circuit direct : deux potentiels différents (L1 et N, L1 et L2, 24V et 0V, phase et PE) sur un même fil ;
   - borne de terre (PE) d'un appareil reliée à un conducteur actif ;
   - tension d'un récepteur (bobine, voyant, lampe…) saisie différente de celle qu'il peut recevoir, ou nature (~ / =) différente ;
   - récepteur dont une borne ne rejoint aucune source (jamais alimenté), ou qui ne reçoit qu'un seul potentiel ;
   - moteur triphasé auquel il manque une phase ;
   - bornes oubliées : appareil raccordé en partie (une borne libre).
   « Peut recevoir » : en supposant tous les contacts, boutons et protections fermés (chemins possibles). */
import { SYM_BY } from './schemasymboles.js';
import { appareils, controlesSchema, equipotentielles, nomsBornes, position } from './schema.js';
import { comp } from './simulation.js';
import { composantDe, fmt } from './bibelec.js';

const U_PN = 230, U_PP = 400; // réseau supposé (France) : 230 V entre phase et neutre, 400 V entre phases
const PHASES = new Set(['L1', 'L2', 'L3']);
/* jeton d'une étiquette de potentiel : L1, L2, L3, N, PE, DC+:<tension ou ?>, DC- ; null pour un autre nom */
function jeton(nom) {
  const n = String(nom || '').trim().toUpperCase().replace(/\s+/g, '').replace('−', '-');
  if (n === 'L' || n === 'L1' || n === 'PH') return 'L1';
  if (n === 'L2' || n === 'L3' || n === 'N' || n === 'PE') return n;
  const m = /^\+?(\d+(?:[.,]\d+)?)V(DC|CC|=)?$/.exec(n);
  if (m && Number(m[1].replace(',', '.')) > 0) return 'DC+:' + Number(m[1].replace(',', '.'));
  if (/^0V(DC|CC|=)?$/.test(n) || n === '-' || n === 'M' || n === '0') return 'DC-';
  if (n === '+') return 'DC+:?';
  return null;
}
const actif = (t) => t !== 'PE';
/* tension entre deux jetons : { u (V ou null si inconnue), nat '~' | '=', txt } ou null s'il n'y en a pas */
function entre(x, y) {
  if (x === y || x === 'PE' || y === 'PE') return null;
  if (PHASES.has(x) && PHASES.has(y)) return { u: U_PP, nat: '~', txt: `${x} – ${y}` };
  if ((PHASES.has(x) && y === 'N') || (PHASES.has(y) && x === 'N')) return { u: U_PN, nat: '~', txt: `${PHASES.has(x) ? x : y} – N` };
  const p = /^DC\+:/.test(x) ? x : /^DC\+:/.test(y) ? y : null, m = x === 'DC-' || y === 'DC-' ? 'DC-' : null;
  if (p && m) { const v = p.slice(4); return { u: v === '?' ? null : Number(v), nat: '=', txt: `${v === '?' ? '+' : v + ' V'} – 0 V` }; }
  const tx = /^T([+-]):(.*):(.*)$/.exec(x), ty = /^T([+-]):(.*):(.*)$/.exec(y);
  if (tx && ty && tx[2] === ty[2] && tx[1] !== ty[1]) return { u: tx[3] === '?' ? null : Number(tx[3]), nat: '~', txt: `secondaire du transformateur` };
  return null;
}
const libU = (t) => (t.u == null ? `tension inconnue (${t.txt})` : `${fmt(t.u)} V ${t.nat} (${t.txt}${t.nat === '~' && !/secondaire/.test(t.txt) ? ', réseau 230/400 V supposé' : ''})`);

/* paires de bornes qu'un symbole PEUT relier (tous contacts fermés) */
function liaisonsPossibles(d) {
  const k = comp(d), p = [];
  const poles = () => { for (let i = 0; i + 1 < d.bornes.length; i += 2) p.push([i, i + 1]); };
  if (k && ['protection', 'poussoir', 'manuel', 'thermique', 'passant'].includes(k.k)) poles();
  else if (k && k.k === 'vv') p.push([0, 1], [0, 2]);
  else if (k && k.k === 'permut') p.push([0, 2], [1, 3], [0, 3], [1, 2]);
  else if (k && k.k === 'detecteur') p.push([0, 2]);
  else if (d.role === 'contact' && d.bornes.length >= 2 && d.bornes.length % 2 === 0) poles();
  return p;
}
/* analyse du schéma : équipotentielles, jetons directs (sur le fil) et possibles (à travers les contacts) */
function analyser(sch) {
  const eq = equipotentielles(sch), syms = [];
  sch.folios.forEach((f, fi) => { for (const s of f.syms) { const d = SYM_BY.get(s.t); if (d) syms.push({ fi, s, d }); } });
  const netDe = (s, i) => { const n = eq.parBorne.get(`${s.id}:${i}`); return n ? n.id : null; };
  const direct = new Map(); // net → jetons des étiquettes posées sur ce fil
  const add = (m, id, t) => { if (id == null || !t) return; if (!m.has(id)) m.set(id, new Set()); m.get(id).add(t); };
  for (const n of eq.nets) for (const m of n.membres) if (m.sym.t && SYM_BY.get(m.sym.t) && SYM_BY.get(m.sym.t).role === 'pot') add(direct, n.id, jeton(m.sym.num));
  /* sources ajoutées par les alimentations et transformateurs de Calque (tension saisie sur le symbole, sinon inconnue) */
  for (const x of syms) {
    const v = (k) => (x.s.car && x.s.car[k] && typeof x.s.car[k].v === 'number' ? x.s.car[k].v : '?');
    if (x.s.t === 'alim') { add(direct, netDe(x.s, 2), 'DC+:' + v('us')); add(direct, netDe(x.s, 3), 'DC-'); }
    if (x.s.t === 'transfo') { add(direct, netDe(x.s, 2), `T+:${x.s.id}:${v('u2')}`); add(direct, netDe(x.s, 3), `T-:${x.s.id}:${v('u2')}`); }
  }
  /* chemins possibles : union des fils reliés par un contact, un bouton ou une protection */
  const par = new Map(); for (const n of eq.nets) par.set(n.id, n.id);
  const find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
  for (const x of syms) for (const [i, j] of liaisonsPossibles(x.d)) { const a = netDe(x.s, i), b = netDe(x.s, j); if (a != null && b != null) { const ra = find(a), rb = find(b); if (ra !== rb) par.set(ra, rb); } }
  const possible = new Map();
  for (const [id, ts] of direct) for (const t of ts) add(possible, find(id), t);
  const jetonsPossibles = (nid) => (nid == null ? new Set() : possible.get(find(nid)) || new Set());
  return { eq, syms, netDe, direct, jetonsPossibles, sources: [...direct.values()].some((s) => [...s].some(actif)) };
}
/* tensions qu'un récepteur à deux bornes (ou deux bornes données) peut recevoir */
function tensionsPossibles(A, s, i, j) {
  const a = A.jetonsPossibles(A.netDe(s, i)), b = A.jetonsPossibles(A.netDe(s, j)), out = new Map();
  for (const x of a) for (const y of b) { const t = entre(x, y); if (t) out.set(`${t.u}${t.nat}${t.txt}`, t); }
  return [...out.values()];
}
const ESTCHARGE = (d) => { const k = comp(d); return d.role === 'bobine' || (!!k && k.k === 'charge'); };
/* caractéristique de tension saisie d'un récepteur : { u, nat } (nat null si non saisie) ou null */
function tensionSaisie(s, d) {
  const c = composantDe(d); if (!c || !s.car) return null;
  const k = c.car.find((x) => x.k === 'uc') || c.car.find((x) => x.k === 'u' && x.type === 'n');
  const x = k && s.car[k.k]; if (!x || typeof x.v !== 'number') return null;
  const n = s.car.nat && s.car.nat.v;
  return { u: x.v, nat: n ? (/continu/.test(n) ? '=' : '~') : null };
}
const nomSym = (s, d) => s.rep || d.n;
const proche = (a, b) => Math.abs(a - b) <= 0.1 * Math.max(a, b);

function controlesRaccordements(sch) {
  if (!sch || !Array.isArray(sch.folios)) return [];
  const A = analyser(sch), out = [], app = appareils(sch);
  const dit = (niveau, x, msg, regle) => out.push({ niveau, msg, rep: x ? x.s.rep : undefined, sym: x ? x.s.id : undefined, fi: x ? x.fi : undefined, type: 'raccordement', regle });
  /* 1. court-circuit direct : deux potentiels sur un même fil */
  for (const n of A.eq.nets) {
    const ts = [...(A.direct.get(n.id) || [])];
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const pe = ts[i] === 'PE' || ts[j] === 'PE';
      if (pe ? ts.some((t) => t !== 'PE') : entre(ts[i], ts[j])) {
        /* étiquette en cause : celle posée sur un même fil (sans compter les liaisons par le nom) qu'une étiquette de l'autre potentiel */
        const pots = n.membres.filter((x) => SYM_BY.get(x.sym.t).role === 'pot'), loc = locaux(sch);
        const m = pots.find((x) => jeton(x.sym.num) === ts[j] && pots.some((y) => jeton(y.sym.num) === ts[i] && loc(x) === loc(y))) || pots.find((x) => jeton(x.sym.num) === ts[j]) || pots[0], fi = m ? m.fi : n.folios[0];
        out.push({ niveau: 'erreur', msg: `Fil ${n.nom} (folio ${fi + 1}) : ${pe ? 'la terre (PE) est reliée à un conducteur actif' : `${lib(ts[i])} et ${lib(ts[j])} sont reliés directement : court-circuit`}.`, sym: m ? m.sym.id : undefined, fi, type: 'raccordement', regle: pe ? 'rac_terre_active' : 'rac_court_circuit' });
        i = ts.length; break;
      }
    }
  }
  for (const x of A.syms) {
    const { s, d } = x; if (d.role === 'pot' || d.role === 'renvoi') continue;
    const noms = nomsBornes(s, app);
    const lie = d.bornes.map((b, i) => A.netDe(s, i) != null);
    /* 2. borne de terre d'un appareil reliée à un conducteur actif ; terre d'un moteur oubliée */
    d.bornes.forEach((b, i) => {
      if (!/^(pe|terre)$/i.test(b.n)) return;
      const ts = A.direct.get(A.netDe(s, i)) || new Set();
      if ([...ts].some(actif)) dit('erreur', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : sa borne de terre ${b.n} est reliée à ${[...ts].filter(actif).map(lib).join(', ')}.`, 'rac_terre_active');
      else if (!lie[i] && lie.some(Boolean)) dit('avertissement', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : borne de terre ${b.n} non raccordée.`, 'rac_terre_oubliee');
    });
    /* 3. bornes oubliées : appareil raccordé en partie */
    const libres = d.bornes.map((b, i) => i).filter((i) => !lie[i] && !/^(pe|terre)$/i.test(d.bornes[i].n));
    if (libres.length && libres.length < d.bornes.length) {
      const k = comp(d), important = d.bornes.length <= 2 || ESTCHARGE(d) || (k && k.k === 'moteur3') || d.role === 'contact';
      dit(important ? 'avertissement' : 'suggestion', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : borne${libres.length > 1 ? 's' : ''} ${libres.map((i) => noms[i] || d.bornes[i].n).join(', ')} non raccordée${libres.length > 1 ? 's' : ''}.`, 'rac_borne_oubliee');
    }
    if (!A.sources) continue; // sans étiquette de potentiel, les tensions ne sont pas connues
    /* 4. moteur triphasé : phases reçues */
    const k = comp(d);
    if (k && k.k === 'moteur3' && Array.isArray(k.bornes) && k.bornes.every((i) => lie[i])) {
      const ph = new Set(); for (const i of k.bornes) for (const t of A.jetonsPossibles(A.netDe(s, i))) if (PHASES.has(t)) ph.add(t);
      if (ph.size && ph.size < 3) dit('avertissement', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : moteur triphasé qui ne peut recevoir que ${[...ph].sort().join(', ')} : il manque ${['L1', 'L2', 'L3'].filter((p) => !ph.has(p)).join(', ')}.`, 'rac_phase_manquante');
    }
    /* 5. récepteur à deux bornes : alimentation possible et tension saisie */
    if (ESTCHARGE(d) && d.bornes.length === 2 && lie[0] && lie[1]) {
      const a = A.jetonsPossibles(A.netDe(s, 0)), b = A.jetonsPossibles(A.netDe(s, 1));
      const ts = tensionsPossibles(A, s, 0, 1);
      if (!ts.length) {
        if (![...a].some(actif) || ![...b].some(actif)) { const i = ![...a].some(actif) ? 0 : 1; dit('avertissement', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : la borne ${noms[i] || d.bornes[i].n} ne rejoint aucune source : ${d.role === 'bobine' ? 'la bobine' : 'l’appareil'} ne peut jamais être alimenté${d.role === 'bobine' ? 'e' : ''}.`, 'rac_sans_source'); }
        else dit('avertissement', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : ses deux bornes ne reçoivent que ${[...new Set([...a, ...b])].filter(actif).map(lib).join(', ')} : aucune tension à ses bornes.`, 'rac_sans_source');
        continue;
      }
      const sa = tensionSaisie(s, d); if (!sa) continue;
      const connues = ts.filter((t) => t.u != null);
      const bonne = connues.some((t) => proche(t.u, sa.u) && (!sa.nat || sa.nat === t.nat));
      if (connues.length && !bonne) {
        const quoi = d.role === 'bobine' ? 'bobine' : 'appareil';
        dit('erreur', x, `${nomSym(s, d)} (${position(x.fi, s.x)}) : ${quoi} prévu${quoi === 'bobine' ? 'e' : ''} pour ${fmt(sa.u)} V${sa.nat ? ' ' + sa.nat : ''} (valeur saisie) mais alimenté${quoi === 'bobine' ? 'e' : ''} en ${connues.map(libU).join(' ou ')}.`, 'rac_tension');
      }
    }
  }
  return out;
}
/* fil local d'une étiquette de potentiel : équipotentielles calculées sans relier les étiquettes de même nom */
function locaux(sch) {
  const nu = { folios: sch.folios.map((f) => Object.assign({}, f, { syms: f.syms.map((x) => (SYM_BY.get(x.t) && SYM_BY.get(x.t).role === 'pot' ? Object.assign({}, x, { num: undefined }) : x)) })) };
  const e = equipotentielles(nu);
  return (m) => { const n = e.parBorne.get(`${m.sym.id}:${m.borne}`); return n ? n.id : 'seul:' + m.sym.id; };
}
const lib = (t) => (/^DC\+:/.test(t) ? (t.slice(4) === '?' ? '+' : t.slice(4) + ' V') : t === 'DC-' ? '0 V' : /^T[+-]:/.test(t) ? 'secondaire du transformateur' : t);

/* tous les contrôles du schéma : ceux du moteur des schémas (repères, renvois, borniers) puis ceux des raccordements */
function controlerTout(sch) { return [...controlesSchema(sch), ...controlesRaccordements(sch)]; }
/* pour le panneau d'un symbole : tensions que peut recevoir un récepteur à deux bornes (texte) ; [] sinon */
function alimentationDe(sch, s) {
  const d = SYM_BY.get(s.t); if (!d || !ESTCHARGE(d) || d.bornes.length !== 2) return [];
  return tensionsPossibles(analyser(sch), s, 0, 1).map(libU);
}

export { alimentationDe, controlerTout, controlesRaccordements, entre, jeton };

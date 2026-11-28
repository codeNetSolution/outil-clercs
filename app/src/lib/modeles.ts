import type { Dossier, Etude, Partie } from './store';

export interface ModeleActe {
  id: string;
  titre: string;
  categorie: string;
  contenu: string; // texte avec des champs {{nom.du.champ}}
}

/**
 * Trames indicatives. Elles doivent être relues et adaptées par l'étude
 * avant toute utilisation : elles ne remplacent pas les formules de l'étude.
 */
export const MODELES_DEFAUT: ModeleActe[] = [
  {
    id: 'lettre-pieces',
    titre: 'Lettre de demande de pièces',
    categorie: 'Courrier',
    contenu: `{{etude.nomNotaire}}
{{etude.etude}}
{{etude.adresse}}

{{client.civilite}} {{client.prenoms}} {{client.nom}}
{{client.adresse}}

{{etude.ville}}, le {{date.jour}}

Réf. : {{dossier.reference}} – {{dossier.intitule}}

{{client.civilite}},

Dans le cadre du dossier visé en référence, et afin de nous permettre de poursuivre son traitement, nous vous remercions de bien vouloir nous transmettre dans les meilleurs délais les documents suivants :

{{dossier.piecesManquantes}}

Nous restons à votre disposition pour tout renseignement complémentaire.

Nous vous prions d'agréer, {{client.civilite}}, l'expression de nos salutations distinguées.

Pour {{etude.nomNotaire}},
Le clerc en charge du dossier`,
  },
  {
    id: 'procuration-vente',
    titre: 'Procuration pour vendre',
    categorie: 'Vente',
    contenu: `PROCURATION POUR VENDRE

LE SOUSSIGNÉ :
{{vendeur.identite}}

Constitue pour mandataire spécial, avec faculté d'agir ensemble ou séparément, tout clerc ou collaborateur de l'office notarial de {{etude.nomNotaire}}, {{etude.adresse}},

AUQUEL il donne pouvoir de, pour lui et en son nom :

VENDRE, au profit de {{acquereur.civilite}} {{acquereur.prenoms}} {{acquereur.nom}}, le bien ci-après désigné :

{{bien.description}}
Situé à {{bien.adresse}}, {{bien.commune}}
Figurant au cadastre : {{bien.cadastre}}

Moyennant le prix principal de {{bien.prixLettres}} ({{bien.prix}}).

En conséquence, signer l'acte de vente, faire toutes déclarations, recevoir le prix et en donner quittance, élire domicile, substituer et généralement faire le nécessaire.

Fait à {{lieu.signature}}, le {{date.jour}}

Signature précédée de la mention manuscrite « Bon pour pouvoir »`,
  },
  {
    id: 'attestation-vente',
    titre: "Attestation d'acquisition",
    categorie: 'Vente',
    contenu: `ATTESTATION

Je soussigné(e), {{etude.nomNotaire}}, notaire à {{etude.ville}},

Certifie que, suivant acte reçu par mes soins le {{date.acte}}, {{acquereur.civilite}} {{acquereur.prenoms}} {{acquereur.nom}}, demeurant {{acquereur.adresse}}, a acquis de {{vendeur.civilite}} {{vendeur.prenoms}} {{vendeur.nom}} le bien suivant :

{{bien.description}}
Situé {{bien.adresse}}, {{bien.commune}}
Cadastré {{bien.cadastre}}

Moyennant le prix de {{bien.prix}}.

La présente attestation est délivrée pour servir et valoir ce que de droit.

Fait à {{etude.ville}}, le {{date.jour}}

{{etude.nomNotaire}}`,
  },
  {
    id: 'provision-frais',
    titre: 'Demande de provision sur frais',
    categorie: 'Courrier',
    contenu: `{{etude.nomNotaire}}
{{etude.etude}}
{{etude.adresse}}

{{client.civilite}} {{client.prenoms}} {{client.nom}}
{{client.adresse}}

{{etude.ville}}, le {{date.jour}}

Réf. : {{dossier.reference}} – {{dossier.intitule}}

{{client.civilite}},

En vue de la signature de l'acte, nous vous remercions de bien vouloir nous adresser, par virement sur le compte de l'office ouvert à la Caisse des dépôts et consignations, une provision sur frais d'un montant de {{montant.provision}}.

Ce montant correspond à une estimation des droits, taxes, émoluments et débours ; un décompte définitif vous sera adressé après l'accomplissement des formalités.

Nous vous prions d'agréer, {{client.civilite}}, l'expression de nos salutations distinguées.`,
  },
  {
    id: 'convocation-signature',
    titre: 'Convocation à la signature',
    categorie: 'Courrier',
    contenu: `{{client.civilite}} {{client.prenoms}} {{client.nom}}
{{client.adresse}}

{{etude.ville}}, le {{date.jour}}

Réf. : {{dossier.reference}} – {{dossier.intitule}}

{{client.civilite}},

Nous avons le plaisir de vous informer que la signature de l'acte est fixée au :

{{date.signature}} à {{heure.signature}}
en l'office notarial, {{etude.adresse}}

Nous vous remercions de vous munir d'une pièce d'identité en cours de validité.

Nous vous prions d'agréer, {{client.civilite}}, l'expression de nos salutations distinguées.`,
  },
];

const CHAMP = /\{\{\s*([\w.]+)\s*\}\}/g;

export function extraireChamps(contenu: string): string[] {
  return [...new Set([...contenu.matchAll(CHAMP)].map((m) => m[1]))];
}

export function remplir(contenu: string, valeurs: Record<string, string>): string {
  return contenu.replace(CHAMP, (_, cle: string) => valeurs[cle]?.trim() || `[${cle}]`);
}

const dateFr = (iso: string) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

function identite(p: Partie): string {
  const ne = p.civilite === 'Mme' ? 'née' : 'né';
  const morceaux = [`${p.civilite} ${p.prenoms} ${p.nom.toUpperCase()}`.trim()];
  if (p.profession) morceaux.push(p.profession);
  if (p.dateNaissance) morceaux.push(`${ne} le ${dateFr(p.dateNaissance)}${p.lieuNaissance ? ` à ${p.lieuNaissance}` : ''}`);
  if (p.situation) morceaux.push(p.situation);
  if (p.adresse) morceaux.push(`demeurant ${p.adresse}`);
  return morceaux.join(', ');
}

const normaliser = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

/** Pré-remplit les champs d'un modèle à partir d'un dossier et des informations de l'étude. */
export function valeursDepuisDossier(dossier: Dossier | undefined, etude: Etude): Record<string, string> {
  const v: Record<string, string> = { 'date.jour': dateFr(new Date().toISOString()) };
  for (const [k, val] of Object.entries(etude)) v[`etude.${k}`] = String(val ?? '');
  if (!dossier) return v;

  v['dossier.reference'] = dossier.reference;
  v['dossier.intitule'] = dossier.intitule;
  v['dossier.piecesManquantes'] = dossier.pieces
    .filter((p) => !p.recue)
    .map((p) => `– ${p.libelle}`)
    .join('\n');
  v['bien.adresse'] = dossier.bien.adresse;
  v['bien.commune'] = dossier.bien.commune;
  v['bien.cadastre'] = dossier.bien.cadastre;
  v['bien.description'] = dossier.bien.description;
  if (dossier.bien.prix) {
    v['bien.prix'] = dossier.bien.prix.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
    v['bien.prixLettres'] = nombreEnLettres(dossier.bien.prix) + ' euros';
  }

  const ajouterPartie = (prefixe: string, p: Partie) => {
    if (v[`${prefixe}.nom`] !== undefined) return; // la première partie du rôle l'emporte
    for (const [k, val] of Object.entries(p)) if (typeof val === 'string') v[`${prefixe}.${k}`] = val;
    v[`${prefixe}.nom`] = p.nom.toUpperCase();
    v[`${prefixe}.identite`] = identite(p);
  };
  dossier.parties.forEach((p) => p.role && ajouterPartie(normaliser(p.role), p));
  if (dossier.parties[0]) ajouterPartie('client', dossier.parties[0]);
  return v;
}

/** Conversion d'un entier en toutes lettres (orthographe traditionnelle). */
export function nombreEnLettres(n: number): string {
  n = Math.floor(n);
  if (n === 0) return 'zéro';
  const unites = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const dizaines = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

  const moinsDeCent = (x: number): string => {
    if (x < 20) return unites[x];
    const d = Math.floor(x / 10);
    let u = x % 10;
    if (d === 7 || d === 9) u += 10;
    let s = dizaines[d];
    if (u === 0) return d === 8 ? s + 's' : s;
    if ((u === 1 || u === 11) && d < 8) s += ' et ';
    else s += '-';
    return s + unites[u];
  };

  const moinsDeMille = (x: number, finale: boolean): string => {
    const c = Math.floor(x / 100);
    const r = x % 100;
    let s = '';
    if (c > 0) s = c === 1 ? 'cent' : `${unites[c]} cent${r === 0 && finale ? 's' : ''}`;
    if (r > 0) s += (s ? ' ' : '') + moinsDeCent(r);
    if (!finale && s.endsWith('quatre-vingts')) s = s.slice(0, -1);
    return s;
  };

  const parties: string[] = [];
  const milliards = Math.floor(n / 1e9);
  const millions = Math.floor((n % 1e9) / 1e6);
  const milliers = Math.floor((n % 1e6) / 1000);
  const reste = n % 1000;
  if (milliards) parties.push(`${moinsDeMille(milliards, true)} milliard${milliards > 1 ? 's' : ''}`);
  if (millions) parties.push(`${moinsDeMille(millions, true)} million${millions > 1 ? 's' : ''}`);
  if (milliers) parties.push(milliers === 1 ? 'mille' : `${moinsDeMille(milliers, false)} mille`);
  if (reste) parties.push(moinsDeMille(reste, true));
  return parties.join(' ');
}

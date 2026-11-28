import { describe, expect, it } from 'vitest';
import { calculerFraisAcquisition, PARAMS_DEFAUT } from './fraisAcquisition';
import { calculerDroits, tauxUsufruit, demembrement } from './succession';

describe('frais d\'acquisition', () => {
  it('émoluments proportionnels sur 100 000 €', () => {
    // 6500*3.87% + 10500*1.596% + 43000*1.064% + 40000*0.799%
    // = 251.55 + 167.58 + 457.52 + 319.60 = 1196.25
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 100000 });
    expect(r.emolumentsBrutHT).toBeCloseTo(1196.25, 2);
  });

  it('DMTO ancien à 4,50 % → taux global 5,80665 %', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 200000, tauxDepartemental: 4.5 });
    expect(r.droits.tauxGlobal).toBeCloseTo(5.8067, 3);
    expect(r.droits.total).toBeCloseTo(11613.3, 1);
  });

  it('DMTO ancien à 5 % → taux global 6,31850 %', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 200000, tauxDepartemental: 5 });
    expect(r.droits.tauxGlobal).toBeCloseTo(6.3185, 3);
  });

  it('primo-accédant plafonné à 4,50 %', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 200000, tauxDepartemental: 5, primoAccedant: true });
    expect(r.droits.tauxDepartementalEffectif).toBe(4.5);
  });

  it('neuf : TPF 0,715 %', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 300000, typeBien: 'neuf' });
    expect(r.droits.tauxGlobal).toBeCloseTo(0.7148, 3);
  });

  it('mobilier déduit de l\'assiette', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 210000, mobilier: 10000 });
    expect(r.assiette).toBe(200000);
  });

  it('CSI minimum 15 €', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 5000 });
    expect(r.csi).toBe(15);
  });

  it('remise de 20 % sur la tranche > 100 000 €', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 200000, remisePct: 20 });
    // tranche > 100k : 100000 * 0.799% = 799 → remise 159.80
    expect(r.remise).toBeCloseTo(159.8, 2);
  });
});

describe('droits de succession / donation', () => {
  it('enfant, succession 300 000 € → 38 194 €', () => {
    // base 200 000 : 403.6 + 403.7 + 573.45 + 36813.6 = 38194.35
    const r = calculerDroits({ operation: 'succession', lien: 'enfant', montant: 300000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false });
    expect(r.baseTaxable).toBe(200000);
    expect(r.droits).toBe(38194);
  });

  it('conjoint exonéré en succession', () => {
    const r = calculerDroits({ operation: 'succession', lien: 'conjoint', montant: 500000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false });
    expect(r.droits).toBe(0);
    expect(r.exonere).toBe(true);
  });

  it('frère : 15 932 € d\'abattement puis 35 % / 45 %', () => {
    const r = calculerDroits({ operation: 'succession', lien: 'frereSoeur', montant: 50000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false });
    // base 34068 : 24430*35% + 9638*45% = 8550.5 + 4337.1 = 12887.6
    expect(r.droits).toBe(12888);
  });

  it('rappel fiscal : donation antérieure qui consomme l\'abattement', () => {
    const avec = calculerDroits({ operation: 'donation', lien: 'enfant', montant: 50000, handicap: false, donationsAnterieures: 100000, donFamilialArgent: false });
    // abattement épuisé, base 50 000 taxée depuis la 1re tranche
    const sans = calculerDroits({ operation: 'donation', lien: 'enfant', montant: 150000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false });
    expect(avec.droits).toBe(sans.droits);
  });

  it('rappel fiscal : les tranches basses sont déjà consommées', () => {
    const r = calculerDroits({ operation: 'donation', lien: 'enfant', montant: 10000, handicap: false, donationsAnterieures: 120000, donFamilialArgent: false });
    // base antérieure 20 000 → la nouvelle donation est entièrement taxée à 20 %
    expect(r.droits).toBe(2000);
  });
});

describe('usufruit art. 669', () => {
  it.each([
    [20, 90], [21, 80], [30, 80], [31, 70], [50, 60], [51, 50], [65, 40], [71, 30], [80, 30], [81, 20], [90, 20], [91, 10],
  ])('%i ans → %i %%', (age, t) => expect(tauxUsufruit(age)).toBe(t));

  it('démembrement', () => {
    expect(demembrement(400000, 72)).toMatchObject({ usufruit: 120000, nuePropriete: 280000 });
  });
});

import { nombreEnLettres, remplir, extraireChamps } from './modeles';

describe('nombre en lettres', () => {
  it.each([
    [21, 'vingt et un'], [71, 'soixante et onze'], [80, 'quatre-vingts'], [81, 'quatre-vingt-un'],
    [91, 'quatre-vingt-onze'], [200, 'deux cents'], [250, 'deux cent cinquante'], [1000, 'mille'],
    [80000, 'quatre-vingt mille'], [200000, 'deux cent mille'], [250000, 'deux cent cinquante mille'],
    [1250000, 'un million deux cent cinquante mille'], [2000000, 'deux millions'],
    [345678, 'trois cent quarante-cinq mille six cent soixante-dix-huit'],
  ])('%i → %s', (n, s) => expect(nombreEnLettres(n)).toBe(s));
});

describe('modèles', () => {
  it('extrait et remplit les champs', () => {
    const t = 'Bonjour {{client.nom}}, réf {{ dossier.reference }} {{client.nom}}';
    expect(extraireChamps(t)).toEqual(['client.nom', 'dossier.reference']);
    expect(remplir(t, { 'client.nom': 'DUPONT' })).toBe('Bonjour DUPONT, réf [dossier.reference] DUPONT');
  });
});

import { DEPARTEMENTS, trouverDepartement } from './departements';

describe('table des départements (DGFiP 1er juin 2026)', () => {
  it('contient 96 départements de métropole + 5 DOM + la métropole de Lyon, codes uniques', () => {
    expect(DEPARTEMENTS.length).toBe(102);
    expect(new Set(DEPARTEMENTS.map((d) => d.code)).size).toBe(DEPARTEMENTS.length);
  });
  it('départements restés à 4,50 % et Indre à 3,80 %', () => {
    const a45 = DEPARTEMENTS.filter((d) => d.taux === 4.5).map((d) => d.code);
    expect(a45).toEqual(['05', '06', '07', '16', '26', '48', '60', '65', '71', '971', '976']);
    expect(trouverDepartement('36')).toMatchObject({ taux: 3.8, tauxPrimo: 3.8 });
  });
  it('Indre : taux global 5,09 % même pour un primo-accédant', () => {
    const d = trouverDepartement('36')!;
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 100000, departement: '36', tauxDepartemental: d.taux, tauxPrimoAccedant: d.tauxPrimo, primoAccedant: true });
    expect(r.droits.tauxGlobal).toBeCloseTo(5.0901, 3);
  });
});

import { departementDepuisCodePostal } from './departements';

describe('département depuis le code postal', () => {
  it.each([
    ['69008 Lyon', '69M'], ['75011 Paris', '75'], ['36000 Châteauroux', '36'], ['20000 Ajaccio', '2A'],
    ['20200 Bastia', '2B'], ['97400 Saint-Denis', '974'], ['69100 Villeurbanne', undefined], ['Lyon', undefined],
  ])('%s → %s', (t, code) => expect(departementDepuisCodePostal(t)).toBe(code));
});

import { ajouterMois, paques, proroger, delaisVente, delaisSuccession, ENTREES_VENTE_DEFAUT } from './delais';

describe('délais', () => {
  it.each([[2025, '2025-04-20'], [2026, '2026-04-05'], [2027, '2027-03-28'], [2028, '2028-04-16']])('Pâques %i', (a, d) => expect(paques(a)).toBe(d));

  it('ajout de mois (art. 641 CPC)', () => {
    expect(ajouterMois('2026-08-31', 6)).toBe('2027-02-28');
    expect(ajouterMois('2027-08-31', 6)).toBe('2028-02-29');
    expect(ajouterMois('2026-01-15', 2)).toBe('2026-03-15');
    expect(ajouterMois('2026-11-30', 4)).toBe('2027-03-30');
  });

  it('prorogation au jour ouvrable suivant (art. 642 CPC)', () => {
    expect(proroger('2026-12-06')).toMatchObject({ date: '2026-12-07', proroge: true, motif: 'dimanche' });
    expect(proroger('2026-05-14')).toMatchObject({ date: '2026-05-15', motif: 'Ascension' });
    expect(proroger('2026-12-25')).toMatchObject({ date: '2026-12-28', motif: 'Noël' }); // ven. férié → lundi
    expect(proroger('2026-12-08')).toMatchObject({ date: '2026-12-08', proroge: false });
  });

  it('rétractation SRU : présentation le jeudi 26/11/2026 → fin le lundi 07/12/2026', () => {
    const [sru] = delaisVente({ ...ENTREES_VENTE_DEFAUT, datePresentationSRU: '2026-11-26' });
    expect(sru.date).toBe('2026-12-07');
    expect(sru.proroge).toBeTruthy();
  });

  it('vente : prêt + préemption', () => {
    const r = delaisVente({ ...ENTREES_VENTE_DEFAUT, dateCompromis: '2026-11-27', joursPret: 45, dateReceptionDIA: '2026-12-31' });
    expect(r.find((x) => x.cle === 'pret')!.date).toBe('2027-01-11');
    expect(r.find((x) => x.cle === 'dia')!.date).toBe('2027-02-28');
  });

  it('succession : 4 mois, 6 mois (métropole) ou 12 mois, 10 ans', () => {
    const r = delaisSuccession({ dateDeces: '2026-08-31', decesEnMetropole: true });
    expect(r.map((x) => x.date)).toEqual(['2026-12-31', '2027-02-28', '2036-08-31']);
    expect(delaisSuccession({ dateDeces: '2026-08-31', decesEnMetropole: false })[1].date).toBe('2027-08-31');
  });
});

describe('signalement des échéances non ouvrables', () => {
  it('préemption expirant un dimanche → remarque', () => {
    const [dia] = delaisVente({ ...ENTREES_VENTE_DEFAUT, dateReceptionDIA: '2026-12-31' });
    expect(dia.date).toBe('2027-02-28');
    expect(dia.remarque).toMatch(/dimanche/);
  });
});

import { abattementIR, abattementPS, anneesDetention, calculerPlusValue, surtaxe, PARAMS_PV_DEFAUT } from './plusValue';

describe('plus-value immobilière', () => {
  it.each([[5, 0, 0], [6, 6, 1.65], [10, 30, 8.25], [21, 96, 26.4], [22, 100, 28], [23, 100, 37], [29, 100, 91], [30, 100, 100]])(
    '%i ans : IR %i %%, PS %f %%', (n, ir, ps) => {
      expect(abattementIR(n)).toBe(ir);
      expect(abattementPS(n)).toBeCloseTo(ps, 2);
    });

  it('années révolues', () => {
    expect(anneesDetention('2012-06-15', '2026-06-14')).toBe(13);
    expect(anneesDetention('2012-06-15', '2026-06-15')).toBe(14);
  });

  it('surtaxe continue aux seuils (lissage)', () => {
    expect(surtaxe(50000)).toBe(0);
    expect(surtaxe(60000)).toBeCloseTo(1200, 6);
    expect(surtaxe(100001)).toBeCloseTo(2000.13, 2);
    expect(surtaxe(260000)).toBeCloseTo(15600, 6);
    expect(surtaxe(300000)).toBeCloseTo(18000, 6);
  });

  it('exemple complet : achat 200 000 € en 2012, vente 350 000 € 14 ans plus tard', () => {
    const r = calculerPlusValue({ ...PARAMS_PV_DEFAUT, dateAcquisition: '2012-06-15', dateCession: '2026-11-28' });
    // prix majoré = 200 000 + 15 000 (7,5 %) + 30 000 (15 %) = 245 000 → PV brute 105 000
    expect(r.prixAcquisitionMajore).toBe(245000);
    expect(r.plusValueBrute).toBe(105000);
    expect(r.annees).toBe(14);
    // IR : abattement 54 % → base 48 300 → 9 177 € ; PS : 14,85 % → base 89 407,50 → 15 378,09 €
    expect(r.baseIR).toBe(48300);
    expect(r.impotRevenu).toBeCloseTo(9177, 2);
    expect(r.basePS).toBeCloseTo(89407.5, 2);
    expect(r.prelevementsSociaux).toBeCloseTo(15378.09, 2);
    expect(r.surtaxe).toBe(0);
  });

  it('succession : pas de forfait de 7,5 %, forfait travaux possible', () => {
    const r = calculerPlusValue({ ...PARAMS_PV_DEFAUT, modeAcquisition: 'succession', fraisAcquisitionReels: 3000, dateAcquisition: '2015-01-01', dateCession: '2026-11-28' });
    expect(r.fraisForfaitApplique).toBe(false);
    expect(r.fraisAcquisitionRetenus).toBe(3000);
    expect(r.travauxForfaitApplique).toBe(true);
  });

  it('forfait travaux refusé avant 5 ans ; résidence principale exonérée', () => {
    expect(calculerPlusValue({ ...PARAMS_PV_DEFAUT, dateAcquisition: '2023-01-01', dateCession: '2026-11-28' }).travauxForfaitApplique).toBe(false);
    expect(calculerPlusValue({ ...PARAMS_PV_DEFAUT, residencePrincipale: true }).total).toBe(0);
  });

  it('LMNP : amortissements réintégrés', () => {
    const r = calculerPlusValue({ ...PARAMS_PV_DEFAUT, amortissementsLMNP: 40000, dateCession: '2026-11-28' });
    expect(r.plusValueBrute).toBe(145000);
  });
});

import { devolution, valoriser, type FamilleDefunt, type Souche } from './devolution';

const enfant = (nom: string, o: Partial<Souche> = {}): Souche => ({ id: nom, nom, vivant: true, commun: true, representants: 0, ...o });
const famille = (o: Partial<FamilleDefunt>): FamilleDefunt => ({
  conjoint: false, ageConjoint: 70, enfants: [], pere: false, mere: false, freresSoeurs: [],
  donationEntreEpoux: false, optionLegale: 'quart', optionDDV: 'usufruit', ...o,
});
const parts = (f: FamilleDefunt) => devolution(f).heritiers.map((h) => `${h.nom}:${h.pp}|${h.us}|${h.np}`);

describe('dévolution légale', () => {
  it('3 enfants sans conjoint : 1/3 chacun', () => {
    expect(parts(famille({ enfants: [enfant('A'), enfant('B'), enfant('C')] }))).toEqual(['A:1/3|0|0', 'B:1/3|0|0', 'C:1/3|0|0']);
  });
  it('représentation : enfant prédécédé avec 2 enfants', () => {
    const r = devolution(famille({ enfants: [enfant('A'), enfant('B', { vivant: false, representants: 2 })] }));
    expect(r.heritiers.map((h) => h.pp.toString())).toEqual(['1/2', '1/4', '1/4']);
    expect(r.heritiers[1].fractionAbattement).toBe(0.5);
  });
  it('conjoint + enfants communs : option 1/4 PP ou usufruit', () => {
    expect(parts(famille({ conjoint: true, enfants: [enfant('A'), enfant('B')] }))).toEqual(['Conjoint survivant:1/4|0|0', 'A:3/8|0|0', 'B:3/8|0|0']);
    expect(parts(famille({ conjoint: true, optionLegale: 'usufruit', enfants: [enfant('A'), enfant('B')] }))).toEqual(['Conjoint survivant:0|1|0', 'A:0|0|1/2', 'B:0|0|1/2']);
  });
  it('enfant non commun : 1/4 PP imposé même si usufruit choisi', () => {
    const r = devolution(famille({ conjoint: true, optionLegale: 'usufruit', enfants: [enfant('A'), enfant('B', { commun: false })] }));
    expect(r.optionConjointOuverte).toBe(false);
    expect(r.heritiers[0].pp.toString()).toBe('1/4');
  });
  it('donation entre époux, 2 enfants, quotité disponible : 1/3 conjoint', () => {
    expect(parts(famille({ conjoint: true, donationEntreEpoux: true, optionDDV: 'quotite', enfants: [enfant('A'), enfant('B')] })))
      .toEqual(['Conjoint survivant:1/3|0|0', 'A:1/3|0|0', 'B:1/3|0|0']);
    expect(parts(famille({ conjoint: true, donationEntreEpoux: true, optionDDV: 'quartUsufruit', enfants: [enfant('A')] })))
      .toEqual(['Conjoint survivant:1/4|3/4|0', 'A:0|0|3/4']);
  });
  it('conjoint sans enfant : avec les deux parents 1/2, 1/4, 1/4 ; avec frères seulement : tout au conjoint', () => {
    expect(parts(famille({ conjoint: true, pere: true, mere: true }))).toEqual(['Conjoint survivant:1/2|0|0', 'Père:1/4|0|0', 'Mère:1/4|0|0']);
    expect(parts(famille({ conjoint: true, freresSoeurs: [enfant('F')] }))).toEqual(['Conjoint survivant:1|0|0']);
  });
  it('mère + 3 frères : 1/4 et 1/4 chacun', () => {
    expect(devolution(famille({ mere: true, freresSoeurs: [enfant('F1'), enfant('F2'), enfant('F3')] })).heritiers.map((h) => h.pp.toString()))
      .toEqual(['1/4', '1/4', '1/4', '1/4']);
  });
  it('les parts totalisent toujours 1 (hors part restante)', () => {
    const r = devolution(famille({ conjoint: true, donationEntreEpoux: true, optionDDV: 'quartUsufruit', enfants: [enfant('A'), enfant('B', { vivant: false, representants: 3 })] }));
    const pp = r.heritiers.reduce((s, h) => s + h.pp.valeur, 0);
    const us = r.heritiers.reduce((s, h) => s + h.us.valeur, 0);
    const np = r.heritiers.reduce((s, h) => s + h.np.valeur, 0);
    expect(pp + us).toBeCloseTo(1, 10);
    expect(np).toBeCloseTo(us, 10);
  });
  it('valorisation : usufruit d\'un conjoint de 72 ans = 30 %', () => {
    const v = valoriser(devolution(famille({ conjoint: true, optionLegale: 'usufruit', enfants: [enfant('A'), enfant('B')] })), 400000, 72);
    expect(v.map((h) => Math.round(h.valeur))).toEqual([120000, 140000, 140000]);
  });
});

describe('droits : représentation', () => {
  it("petit-enfant représentant (moitié d'abattement de 100 000 €)", () => {
    const r = calculerDroits({ operation: 'succession', lien: 'enfant', montant: 150000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false, fractionAbattement: 0.5 });
    expect(r.abattementTotal).toBe(50000);
  });
});

import { prorata, anneeCivile, trimestreCivil } from './prorata';

describe('prorata de taxe foncière', () => {
  it('vente le 1er juillet 2026, jour de signature à la charge de l\'acquéreur : 184/365', () => {
    const r = prorata({ montant: 1200, ...anneeCivile('2026-07-01') }, '2026-07-01', true);
    expect(r.joursAcquereur).toBe(184);
    expect(r.partAcquereur).toBeCloseTo(604.93, 2);
    expect(r.partVendeur + r.partAcquereur).toBeCloseTo(1200, 2);
  });
  it('jour de signature à la charge du vendeur : 183 jours', () => {
    expect(prorata({ montant: 1200, ...anneeCivile('2026-07-01') }, '2026-07-01', false).joursAcquereur).toBe(183);
  });
  it('année bissextile : 366 jours', () => {
    expect(prorata({ montant: 1000, ...anneeCivile('2028-03-01') }, '2028-03-01', true).joursPeriode).toBe(366);
  });
  it('vente le 1er janvier : tout pour l\'acquéreur ; le 31 décembre (jour au vendeur) : rien', () => {
    expect(prorata({ montant: 900, ...anneeCivile('2026-01-01') }, '2026-01-01', true).partAcquereur).toBe(900);
    expect(prorata({ montant: 900, ...anneeCivile('2026-12-31') }, '2026-12-31', false).partAcquereur).toBe(0);
  });
  it('trimestre civil', () => {
    expect(trimestreCivil('2026-11-28')).toEqual({ debut: '2026-10-01', fin: '2026-12-31' });
    expect(trimestreCivil('2028-02-10')).toEqual({ debut: '2028-01-01', fin: '2028-03-31' });
  });
});

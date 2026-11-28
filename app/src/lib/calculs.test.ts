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

const enfant = (nom: string, o: Partial<Souche> = {}): Souche => ({ id: nom, nom, etat: 'vivant', commun: true, representants: 0, ...o });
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
    const r = devolution(famille({ enfants: [enfant('A'), enfant('B', { etat: 'predecede', representants: 2 })] }));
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
    const r = devolution(famille({ conjoint: true, donationEntreEpoux: true, optionDDV: 'quartUsufruit', enfants: [enfant('A'), enfant('B', { etat: 'predecede', representants: 3 })] }));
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

import { joursFeries, zoneDepuisDepartement } from './delais';

describe('jours fériés locaux', () => {
  it('Alsace-Moselle : 26 décembre ; Vendredi saint seulement en option', () => {
    expect(joursFeries(2026, 'alsace').get('2026-12-26')).toBe('2e jour de Noël');
    expect(joursFeries(2026, 'alsace').has('2026-04-03')).toBe(false);
    expect(joursFeries(2026, 'alsaceVendrediSaint').get('2026-04-03')).toBe('Vendredi saint');
    expect(joursFeries(2026).has('2026-12-26')).toBe(false);
  });
  it('outre-mer : abolition de l\'esclavage', () => {
    expect(joursFeries(2026, '972').has('2026-05-22')).toBe(true);
    expect(joursFeries(2026, '976').has('2026-04-27')).toBe(true);
    expect(zoneDepuisDepartement('67')).toBe('alsace');
    expect(zoneDepuisDepartement('974')).toBe('974');
    expect(zoneDepuisDepartement('75')).toBe('national');
  });
  it('rétractation reportée par un jour férié local', () => {
    const [r] = delaisVente({ ...ENTREES_VENTE_DEFAUT, datePresentationSRU: '2026-12-16', zone: 'alsace' });
    expect(r.date).toBe('2026-12-28'); // 26 = samedi + férié, 27 = dimanche → lundi 28
    const [n] = delaisVente({ ...ENTREES_VENTE_DEFAUT, datePresentationSRU: '2026-05-12', zone: '972' });
    expect(n.date).toBe('2026-05-26'); // 22 mai férié en Martinique (ven.), 23-24 week-end, 25 lundi de Pentecôte → mardi 26
  });
});

describe('plus-value : cas particuliers', () => {
  const base = { ...PARAMS_PV_DEFAUT, dateAcquisition: '2012-06-15', dateCession: '2026-11-28' };
  it('terrain à bâtir : pas de forfait travaux ni de surtaxe', () => {
    const r = calculerPlusValue({ ...base, typeBien: 'terrain', prixCession: 900000 });
    expect(r.travauxForfaitApplique).toBe(false);
    expect(r.surtaxe).toBe(0);
  });
  it('retraité modeste : exonération totale', () => {
    expect(calculerPlusValue({ ...base, retraiteModeste: true }).total).toBe(0);
  });
  it('remploi de la moitié du prix : moitié de la plus-value exonérée', () => {
    const r = calculerPlusValue({ ...base, remploiPremierLogement: 175000 });
    expect(r.fractionRemploi).toBe(0.5);
    expect(r.baseIR).toBe(24150);
  });
  it('non-résident EEE : 150 000 € de plus-value nette exonérés, PS à 7,5 %', () => {
    const r = calculerPlusValue({ ...base, prixCession: 900000, nonResidentEEE: true, affilieSecuEEE: true });
    // base IR avant exonération : 655 000 × 46 % = 301 300 → 151 300 après exonération
    expect(r.exonerationNonResident).toBe(150000);
    expect(r.baseIR).toBe(151300);
    expect(r.tauxPS).toBe(7.5);
  });
});

import { calculerAssuranceVie } from './succession';

describe('assurance-vie et exonération fratrie', () => {
  it('990 I : 152 500 € d\'abattement, 20 % puis 31,25 % au-delà de 700 000 €', () => {
    const [a, b] = calculerAssuranceVie([
      { lien: 'enfant', capitalAvant70: 252500, primesApres70: 0 },
      { lien: 'tiers', capitalAvant70: 1052500, primesApres70: 0 },
    ]);
    expect(a.prelevement990I).toBe(20000); // 100 000 × 20 %
    expect(b.prelevement990I).toBe(140000 + 62500); // 700 000 × 20 % + 200 000 × 31,25 %
  });
  it('757 B : 30 500 € partagés entre bénéficiaires non exonérés, conjoint exonéré', () => {
    const r = calculerAssuranceVie([
      { lien: 'conjoint', capitalAvant70: 500000, primesApres70: 100000 },
      { lien: 'enfant', capitalAvant70: 0, primesApres70: 40000 },
      { lien: 'enfant', capitalAvant70: 0, primesApres70: 20000 },
    ]);
    expect(r[0].exonere).toBe(true);
    expect(r[1].abattement757B).toBeCloseTo(20333.33, 2);
    expect(r[2].primesTaxables757B).toBeCloseTo(9833.33, 2);
  });
  it('frère remplissant les conditions de l\'art. 796-0 ter : exonéré', () => {
    const r = calculerDroits({ operation: 'succession', lien: 'frereSoeur', montant: 200000, handicap: false, donationsAnterieures: 0, donFamilialArgent: false, exonerationFratrie: true });
    expect(r.droits).toBe(0);
    expect(calculerAssuranceVie([{ lien: 'frereSoeur', exonerationFratrie: true, capitalAvant70: 400000, primesApres70: 0 }])[0].exonere).toBe(true);
  });
});

describe('dévolution : ordres 3 et 4, renonciation, legs, neveux', () => {
  it('ascendants ordinaires : fente entre les deux branches', () => {
    const r = devolution(famille({ ascendantsPaternels: { nombre: 2, degre: 2 }, ascendantsMaternels: { nombre: 1, degre: 2 } }));
    expect(r.heritiers.map((h) => h.pp.toString())).toEqual(['1/4', '1/4', '1/2']);
  });
  it('une seule branche d\'ascendants : tout pour elle, même s\'il y a des cousins de l\'autre branche', () => {
    const r = devolution(famille({ ascendantsMaternels: { nombre: 1, degre: 3 }, collaterauxPaternels: { nombre: 3, degre: 4 } }));
    expect(r.heritiers.map((h) => h.pp.toString())).toEqual(['1']);
  });
  it('collatéraux ordinaires : fente, puis par tête ; au-delà du 6e degré, rien', () => {
    const r = devolution(famille({ collaterauxPaternels: { nombre: 2, degre: 3 }, collaterauxMaternels: { nombre: 4, degre: 4 } }));
    expect(r.heritiers.map((h) => h.pp.toString())).toEqual(['1/4', '1/4', '1/8', '1/8', '1/8', '1/8']);
    expect(r.heritiers[0].lien).toBe('parent4eDegre');
    expect(devolution(famille({ collaterauxPaternels: { nombre: 1, degre: 7 } })).restant?.fraction.toString()).toBe('1');
  });
  it('un seul parent, pas de frère : 1/2 au parent, 1/2 aux ascendants de l\'autre branche (art. 738-1)', () => {
    const r = devolution(famille({ pere: true, ascendantsMaternels: { nombre: 2, degre: 2 } }));
    expect(r.heritiers.map((h) => `${h.qualite}:${h.pp}`)).toEqual(['Parent:1/2', 'Branche maternelle:1/4', 'Branche maternelle:1/4']);
  });
  it('renonciation sans représentant : la part accroît les autres ; avec représentants : représentation', () => {
    expect(devolution(famille({ enfants: [enfant('A'), enfant('B', { etat: 'renonce' })] })).heritiers.map((h) => h.pp.toString())).toEqual(['1']);
    const r = devolution(famille({ enfants: [enfant('A'), enfant('B', { etat: 'renonce', representants: 2 })] }));
    expect(r.heritiers.map((h) => h.pp.toString())).toEqual(['1/2', '1/4', '1/4']);
    expect(r.avertissements.some((a) => a.includes('art. 754'))).toBe(true);
  });
  it('neveux : plusieurs souches → tarif frères et sœurs partagé ; souche unique → 55 %', () => {
    const plusieurs = devolution(famille({ freresSoeurs: [enfant('F1'), enfant('F2', { etat: 'predecede', representants: 2 })] }));
    expect(plusieurs.heritiers[1]).toMatchObject({ lien: 'frereSoeur', fractionAbattement: 0.5 });
    const unique = devolution(famille({ freresSoeurs: [enfant('F', { etat: 'predecede', representants: 2 })] }));
    expect(unique.heritiers[0]).toMatchObject({ lien: 'neveuNiece', fractionAbattement: 1 });
  });
  it('legs de la quotité disponible au partenaire de PACS (2 enfants) : 1/3', () => {
    const r = devolution(famille({ enfants: [enfant('A'), enfant('B')], legs: { actif: true, beneficiaire: 'Partenaire', lien: 'conjoint', pourcentageQD: 100 } }));
    expect(r.heritiers.map((h) => `${h.nom}:${h.pp}`)).toEqual(['A:1/3', 'B:1/3', 'Partenaire:1/3']);
  });
  it('legs de la moitié de la QD à un tiers, sans réservataire : 1/2', () => {
    const r = devolution(famille({ freresSoeurs: [enfant('F')], legs: { actif: true, beneficiaire: 'Ami', lien: 'tiers', pourcentageQD: 50 } }));
    expect(r.heritiers.map((h) => `${h.nom}:${h.pp}`)).toEqual(['F:1/2', 'Ami:1/2']);
  });
  it('les parts totalisent 1 avec un legs et un usufruit', () => {
    const r = devolution(famille({ conjoint: true, optionLegale: 'usufruit', enfants: [enfant('A'), enfant('B')], legs: { actif: true, beneficiaire: 'X', lien: 'tiers', pourcentageQD: 60 } }));
    const pp = r.heritiers.reduce((s, h) => s + h.pp.valeur, 0);
    const us = r.heritiers.reduce((s, h) => s + h.us.valeur, 0);
    expect(pp + us).toBeCloseTo(1, 10);
  });
});

describe('legs universel', () => {
  it('toute la quotité disponible sans réservataire : seuls restent les légataires', () => {
    const r = devolution(famille({ collaterauxPaternels: { nombre: 2, degre: 3 }, legs: { actif: true, beneficiaire: 'P', lien: 'conjoint', pourcentageQD: 100 } }));
    expect(r.heritiers.map((h) => `${h.nom}:${h.pp}`)).toEqual(['P:1']);
  });
});

import { fraisPret, fraisMainlevee, fraisDonation, fraisSuccession, droitsCessionTitres, tauxTVA } from './fraisActes';
import { calculerViager, facteurAnnuite, fractionImposableRente } from './viager';

describe('frais d\'actes (lot 2)', () => {
  it('prêt de 100 000 € : émoluments 398,76 € HT (art. A444-143)', () => {
    // 6500×1,29 % + 10500×0,532 % + 43000×0,355 % + 40000×0,266 % = 83,85 + 55,86 + 152,65 + 106,40
    const r = fraisPret({ capital: 100000, garantie: 'preteurDeniers', accessoiresPct: 20, formalitesHT: 0, debours: 0 });
    expect(r.emolumentsHT).toBeCloseTo(398.76, 2);
    expect(r.lignes.find((l) => l.libelle.startsWith('Taxe de publicité'))).toBeUndefined(); // prêteur de deniers : pas de TPF
    expect(r.lignes.find((l) => l.libelle.startsWith('Contribution'))!.montant).toBe(60); // 0,05 % × 120 000
  });
  it('hypothèque : TPF 0,70 % + 2,14 % sur le montant garanti', () => {
    const r = fraisPret({ capital: 100000, garantie: 'hypotheque', accessoiresPct: 20, formalitesHT: 0, debours: 0 });
    expect(r.lignes.find((l) => l.libelle === 'Taxe de publicité foncière')!.montant).toBe(840);
    expect(r.lignes.find((l) => l.libelle === "Frais d'assiette")!.montant).toBeCloseTo(17.98, 2);
  });
  it('mainlevée : 78 € jusqu\'à 77 090 €, 150 € au-delà ; CSI 0,10 % min. 15 €', () => {
    expect(fraisMainlevee({ montantInscrit: 50000, formalitesHT: 0, debours: 0 }).emolumentsHT).toBe(78);
    const r = fraisMainlevee({ montantInscrit: 120000, formalitesHT: 0, debours: 0 });
    expect(r.emolumentsHT).toBe(150);
    expect(r.taxes).toBe(120);
  });
  it('donation de 100 000 € : barème standard et barème réduit', () => {
    // 6500×4,837 % + 10500×1,995 % + 43000×1,33 % + 40000×0,998 % = 314,405 + 209,475 + 571,9 + 399,2 = 1494,98
    expect(fraisDonation({ valeur: 100000, argentSeulement: false, valeurImmeubles: 0, tauxTPF: 0.6, formalitesHT: 0, debours: 0 }).emolumentsHT).toBeCloseTo(1494.98, 2);
    expect(fraisDonation({ valeur: 100000, argentSeulement: true, valeurImmeubles: 0, tauxTPF: 0.6, formalitesHT: 0, debours: 0 }).emolumentsHT).toBeCloseTo(717.89, 2); // 150,93 + 100,59 + 274,77 + 191,60
  });
  it('succession : déclaration + attestation + notoriété', () => {
    // déclaration sur 300 000 : 100,62 + 89,355 + 75,4 + 1150,2 = 1415,575 ; attestation sur 200 000 : 125,775 + 111,72 + 94,38 + 904,4 = 1236,275
    const r = fraisSuccession({ actifBrut: 300000, valeurImmeubles: 200000, notoriete: true, formalitesHT: 0, debours: 0 });
    expect(r.emolumentsHT).toBeCloseTo(1415.575 + 1236.275 + 56.6, 1);
  });
  it('outre-mer : majoration et TVA', () => {
    expect(tauxTVA('974')).toBe(8.5);
    expect(tauxTVA('976')).toBe(0);
    const r = fraisPret({ capital: 100000, garantie: 'preteurDeniers', accessoiresPct: 0, formalitesHT: 0, debours: 0, departement: '974' });
    expect(r.emolumentsHT).toBeCloseTo(398.76 * 1.36, 2);
    expect(r.tva).toBeCloseTo(398.76 * 1.36 * 0.085, 2);
  });
  it('frais d\'acquisition à La Réunion : majoration de 36 % et TVA à 8,5 %', () => {
    const r = calculerFraisAcquisition({ ...PARAMS_DEFAUT, prix: 100000, departement: '974', tauxDepartemental: 5 });
    expect(r.majorationDOM).toBe(36);
    expect(r.emolumentsHT).toBeCloseTo(1196.25 * 1.36, 1);
    expect(r.tauxTVA).toBe(8.5);
  });
  it('cession de titres : SPI 5 %, parts 3 % après abattement, actions 0,1 %, minimum 25 €', () => {
    expect(droitsCessionTitres({ type: 'spi', prix: 200000, partsCedees: 50, partsTotal: 100 }).droits).toBe(10000);
    const parts = droitsCessionTitres({ type: 'parts', prix: 100000, partsCedees: 50, partsTotal: 100 });
    expect(parts.abattement).toBe(11500);
    expect(parts.droits).toBe(2655);
    expect(droitsCessionTitres({ type: 'actions', prix: 10000, partsCedees: 1, partsTotal: 1 })).toMatchObject({ droits: 25, minimumApplique: true });
  });
});

describe('viager', () => {
  it('facteur d\'annuité et fraction imposable', () => {
    expect(facteurAnnuite(10, 0)).toBe(10);
    expect(facteurAnnuite(10, 3)).toBeCloseTo(8.5302, 4);
    expect([45, 55, 65, 75].map(fractionImposableRente)).toEqual([70, 50, 40, 30]);
  });
  it('viager occupé : décote du droit d\'usage, puis rente', () => {
    const r = calculerViager({ valeurLibre: 300000, occupe: true, loyerMensuel: 1000, esperanceVie: 10, tauxActualisation: 3, bouquet: 50000, ageCredirentier: 78 });
    expect(r.droitUsage).toBeCloseTo(102362.43, 0);
    expect(r.valeurOccupee).toBeCloseTo(197637.57, 0);
    expect(r.renteMensuelle).toBeCloseTo((197637.57 - 50000) / 8.5302 / 12, 0);
    expect(r.duhFiscal).toBe(54000); // 300 000 × 30 % × 60 %
  });
});

import { calculerQuotesParts, type FamilleBien } from './quotesParts';
import { Fraction } from './fraction';

describe('quotes-parts d\'un bien au fil des décès', () => {
  const fam: FamilleBien = {
    pere: { id: 'P', nom: 'Père', naissance: '1950-01-01' },
    mere: { id: 'M', nom: 'Mère', naissance: '1952-01-01' },
    maries: true,
    enfants: [{ id: 'A', nom: 'A' }, { id: 'B', nom: 'B' }, { id: 'C', nom: 'C' }],
  };
  const commun = new Map([['P', new Fraction(1, 2)], ['M', new Fraction(1, 2)]]);
  const resume = (e: { detentions: { nom: string; pp: Fraction; us: Fraction; np: Fraction }[] }) =>
    Object.fromEntries(e.detentions.map((d) => [d.nom, `${d.pp}|${d.us}|${d.np}`]));

  it('décès du père, la mère choisit l\'usufruit : mère 1/2 PP + 1/2 US, enfants 1/6 NP', () => {
    const [, e1] = calculerQuotesParts(fam, commun, [{ id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } }]);
    expect(resume(e1)).toEqual({ Mère: '1/2|1/2|0', A: '0|0|1/6', B: '0|0|1/6', C: '0|0|1/6' });
  });

  it('puis décès d\'un enfant : mère 1/4 (réunion en pleine propriété), frères et sœurs 3/8 chacun', () => {
    const etapes = calculerQuotesParts(fam, commun, [
      { id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } },
      { id: '2', personneId: 'A', date: '2022-01-01', optionConjoint: { type: 'legale', option: 'quart' } },
    ]);
    // A avait 1/6 NP → mère 1/24 NP (réunie à son usufruit → PP), B et C 1/16 NP chacun
    expect(resume(etapes[2])).toEqual({ Mère: '13/24|11/24|0', B: '0|0|11/48', C: '0|0|11/48' });
    expect(etapes[2].explications.some((x) => x.includes('réunit'))).toBe(true);
  });

  it('option 1/4 en pleine propriété : mère 5/8, enfants 1/8 chacun', () => {
    const [, e1] = calculerQuotesParts(fam, commun, [{ id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'quart' } }]);
    expect(resume(e1)).toEqual({ Mère: '5/8|0|0', A: '1/8|0|0', B: '1/8|0|0', C: '1/8|0|0' });
  });

  it('enchaînement complet : père, A, B, puis mère → tout revient à C', () => {
    const etapes = calculerQuotesParts(fam, commun, [
      { id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } },
      { id: '2', personneId: 'A', date: '2021-01-01', optionConjoint: { type: 'legale', option: 'quart' } },
      { id: '3', personneId: 'B', date: '2022-01-01', optionConjoint: { type: 'legale', option: 'quart' } },
      { id: '4', personneId: 'M', date: '2023-01-01', optionConjoint: { type: 'legale', option: 'quart' } },
    ]);
    expect(resume(etapes[4])).toEqual({ C: '1|0|0' });
  });

  it('les détentions totalisent toujours le bien (PP + US = 1, NP = US)', () => {
    const etapes = calculerQuotesParts(fam, commun, [
      { id: '1', personneId: 'M', date: '2020-01-01', optionConjoint: { type: 'ddv', option: 'quartUsufruit' } },
      { id: '2', personneId: 'B', date: '2021-01-01', optionConjoint: { type: 'legale', option: 'quart' } },
    ]);
    for (const e of etapes) {
      const pp = e.detentions.reduce((s, d) => s + d.pp.valeur, 0);
      const us = e.detentions.reduce((s, d) => s + d.us.valeur, 0);
      const np = e.detentions.reduce((s, d) => s + d.np.valeur, 0);
      expect(pp + us).toBeCloseTo(1, 10);
      expect(np).toBeCloseTo(us, 10);
    }
  });
});

describe('cantonnement du conjoint', () => {
  it('dévolution : 1/4 en usufruit, enfants 1/4 NP et 3/4 PP', () => {
    expect(parts(famille({ conjoint: true, donationEntreEpoux: true, optionDDV: 'cantonnement', cantonnementPct: 25, enfants: [enfant('A'), enfant('B')] })))
      .toEqual(['Conjoint survivant:0|1/4|0', 'A:3/8|0|1/8', 'B:3/8|0|1/8']);
  });
  it('quotes-parts, bien commun : mère 1/2 PP + 1/8 US, chaque enfant (3) 1/24 NP + 1/8 PP', () => {
    const fam: FamilleBien = { pere: { id: 'P', nom: 'Père', naissance: '' }, mere: { id: 'M', nom: 'Mère', naissance: '' }, maries: true, enfants: [{ id: 'A', nom: 'A' }, { id: 'B', nom: 'B' }, { id: 'C', nom: 'C' }] };
    const [, e1] = calculerQuotesParts(fam, new Map([['P', new Fraction(1, 2)], ['M', new Fraction(1, 2)]]), [
      { id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'ddv', option: 'cantonnement', cantonnementPct: 25 } },
    ]);
    expect(Object.fromEntries(e1.detentions.map((d) => [d.nom, `${d.pp}|${d.us}|${d.np}`]))).toEqual({ Mère: '1/2|1/8|0', A: '1/8|0|1/24', B: '1/8|0|1/24', C: '1/8|0|1/24' });
  });
});

describe('quotes-parts : ce que transmet le défunt', () => {
  const fam: FamilleBien = { pere: { id: 'P', nom: 'Père', naissance: '' }, mere: { id: 'M', nom: 'Mère', naissance: '' }, maries: true, enfants: [{ id: 'A', nom: 'A' }, { id: 'B', nom: 'B' }] };
  const commun = new Map([['P', new Fraction(1, 2)], ['M', new Fraction(1, 2)]]);
  it('second parent (usufruitière) : transmet sa pleine propriété, son usufruit s\'éteint', () => {
    const etapes = calculerQuotesParts(fam, commun, [
      { id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } },
      { id: '2', personneId: 'M', date: '2024-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } },
    ]);
    const t = etapes[2].transmission!;
    expect(`${t.pp}|${t.np}|${t.usEteint}`).toBe('1/2|0|1/2');
    expect(t.recu.map((r) => `${r.nom}:${r.pp}|${r.np}|${r.lien}`)).toEqual(['A:1/4|0|enfant', 'B:1/4|0|enfant']);
    expect(t.extinction.map((e) => `${e.nom}:${e.part}`)).toEqual(['A:1/4', 'B:1/4']);
  });
  it('premier parent avec option usufruit : le conjoint reçoit l\'usufruit, les enfants la nue-propriété', () => {
    const [, e1] = calculerQuotesParts(fam, commun, [{ id: '1', personneId: 'P', date: '2020-01-01', optionConjoint: { type: 'legale', option: 'usufruit' } }]);
    expect(e1.transmission!.recu.map((r) => `${r.nom}:${r.pp}|${r.us}|${r.np}|${r.lien}`)).toEqual(['Mère:0|1/2|0|conjoint', 'A:0|0|1/4|enfant', 'B:0|0|1/4|enfant']);
  });
});

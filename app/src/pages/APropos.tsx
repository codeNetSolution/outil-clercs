import { Link } from 'react-router-dom';
import { BookOpen, HeartHandshake, Lock, TriangleAlert } from 'lucide-react';
import { CardHead, PageHeader } from '../components/ui';
import { BAREMES_VERIFIES_LE, LIEN_PROJET, VERSION } from '../config';
import { SOURCE_DMTO } from '../lib/departements';

const liste = { paddingLeft: 18, lineHeight: 1.7, margin: 0, color: 'var(--muted)', fontSize: '0.92rem' } as const;

export default function APropos() {
  return (
    <>
      <PageHeader eyebrow="Aide" titre="À propos" description="Un outil gratuit pour faciliter le travail quotidien des clercs de notaire." />

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <CardHead icon={HeartHandshake} ton="gold" titre="Pourquoi cet outil ?" />
          <p style={{ color: 'var(--muted)' }}>
            Assistant Notariat est offert gratuitement, sans publicité ni abonnement. Il rassemble au même endroit les calculs les plus
            courants (frais d'acquisition, droits de succession et de donation, démembrement), le suivi des dossiers et la rédaction des
            courriers répétitifs.
          </p>
          <p style={{ color: 'var(--muted)', marginBottom: 0 }}>
            Il est développé bénévolement et s'améliore grâce aux retours des professionnels. Une erreur, une idée ?{' '}
            <Link to="/retour">Dites-le-nous</Link>.
          </p>
          {LIEN_PROJET && (
            <p style={{ marginTop: 10, marginBottom: 0 }}>Code ouvert : <a href={LIEN_PROJET} target="_blank" rel="noreferrer">{LIEN_PROJET}</a></p>
          )}
        </div>

        <div className="card">
          <CardHead icon={Lock} ton="ok" titre="Vos données restent chez vous" />
          <ul style={liste}>
            <li>Aucun compte, aucune inscription.</li>
            <li>Les dossiers sont enregistrés <strong>uniquement dans votre navigateur</strong>, sur votre ordinateur.</li>
            <li>Rien n'est envoyé sur internet : ni noms, ni montants, ni documents.</li>
            <li>Aucun cookie publicitaire, aucune mesure d'audience.</li>
          </ul>
          <p className="note" style={{ marginBottom: 0 }}>
            Revers de la médaille : vos dossiers ne suivent pas si vous changez d'ordinateur. Pensez à exporter une sauvegarde depuis{' '}
            <Link to="/parametres">Paramètres</Link>.
          </p>
        </div>

        <div className="card">
          <CardHead icon={TriangleAlert} ton="warn" titre="Limites à connaître" />
          <div className="callout warn" style={{ marginBottom: 14 }}>
            <span>Les résultats sont des <strong>estimations</strong>. Ils ne remplacent ni le logiciel de rédaction de l'étude ni la vérification par le notaire.</span>
          </div>
          <ul style={liste}>
            <li>Barèmes vérifiés le : {BAREMES_VERIFIES_LE}.</li>
            <li>Taux départementaux : tableau officiel de la DGFiP applicable au {SOURCE_DMTO.applicableAu}. Une délibération plus récente d'un département n'y figure pas.</li>
            <li>Non gérés : réductions pour charges de famille, contrats d'assurance-vie « vie-génération », droit de retour, rapport et réduction des donations.</li>
            <li>Les modèles d'actes sont des trames indicatives, à relire et adapter.</li>
          </ul>
        </div>

        <div className="card">
          <CardHead icon={BookOpen} titre="Références utilisées" />
          <ul style={liste}>
            <li>Émoluments : art. A444-91 et A444-174 du Code de commerce.</li>
            <li>Droits de mutation : art. 1594 D, 1584, 1595 et 1647 du CGI ; <a href={SOURCE_DMTO.url} target="_blank" rel="noreferrer">tableau DGFiP des taux</a>.</li>
            <li>Délais : art. 641 et 642 CPC, L271-1 CCH, L213-2 C. urb., 771 et 780 C. civ., 641 CGI ; jours fériés locaux : fiche F2405 de service-public.gouv.fr.</li>
            <li>Assurance-vie : art. 990 I et 757 B du CGI ; exonération des frères et sœurs : art. 796-0 ter du CGI.</li>
            <li>Frais d'actes : art. A444-53, A444-59, A444-63, A444-66, A444-67, A444-141 et A444-143 du Code de commerce ; contribution de sécurité immobilière : art. 881 H à 881 M du CGI.</li>
            <li>Cession de droits sociaux : art. 726 du CGI ; viager : art. 158-6 et 669 du CGI.</li>
            <li>Quotes-parts : extinction et réunion de l'usufruit, art. 617 du Code civil.</li>
            <li>Contribution de sécurité immobilière : art. 879 du CGI.</li>
            <li>Successions et donations : art. 777, 779, 788, 790 B à 790 G du CGI.</li>
            <li>Démembrement : art. 669 du CGI.</li>
            <li>Dévolution légale : art. 734 à 767, 913 et 1094-1 du Code civil ; représentation fiscale : art. 779 I du CGI.</li>
            <li>Plus-value immobilière : art. 150 U à 150 VH, 200 B et 1609 nonies G du CGI ; fiche F10864 de service-public.gouv.fr.</li>
          </ul>
          <p className="note" style={{ marginBottom: 0 }}>Version {VERSION}</p>
        </div>
      </div>
    </>
  );
}

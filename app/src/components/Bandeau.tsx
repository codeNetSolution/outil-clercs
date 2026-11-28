import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';

const CLE = 'notariat.bandeauVu';

const lire = () => {
  try {
    return localStorage.getItem(CLE) === '1';
  } catch {
    return false;
  }
};

/** Avertissement affiché tant que l'utilisateur ne l'a pas fermé. */
export default function Bandeau() {
  const [vu, setVu] = useState(lire);
  if (vu) return null;
  const fermer = () => {
    try {
      localStorage.setItem(CLE, '1');
    } catch {
      /* stockage indisponible : le bandeau réapparaîtra au prochain lancement */
    }
    setVu(true);
  };
  return (
    <div className="callout warn no-print" style={{ marginBottom: 24, alignItems: 'center' }}>
      <FlaskConical size={18} />
      <div style={{ flex: 1 }}>
        <strong>Outil gratuit en phase de test.</strong> Les calculs sont des estimations à vérifier avant toute communication à un
        client. Vos données restent sur votre ordinateur. <Link to="/a-propos">En savoir plus</Link> · <Link to="/retour">Signaler une erreur</Link>
      </div>
      <button className="petit" onClick={fermer}>J'ai compris</button>
    </div>
  );
}

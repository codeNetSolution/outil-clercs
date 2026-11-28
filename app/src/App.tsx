import { useEffect, useState } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  Calculator,
  Receipt,
  PieChart,
  Hourglass,
  Building2,
  CalendarClock,
  TrendingUp,
  GitFork,
  Percent,
  FileSignature,
  FolderOpen,
  HeartHandshake,
  Info,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  Monitor,
  Moon,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import Accueil from './pages/Accueil';
import Dossiers from './pages/Dossiers';
import DossierDetail from './pages/DossierDetail';
import FraisAcquisition from './pages/FraisAcquisition';
import Succession from './pages/Succession';
import Actes from './pages/Actes';
import Parametres from './pages/Parametres';
import APropos from './pages/APropos';
import Retour from './pages/Retour';
import Delais from './pages/Delais';
import PlusValue from './pages/PlusValue';
import Heritiers from './pages/Heritiers';
import Prorata from './pages/Prorata';
import FraisActes from './pages/FraisActes';
import Viager from './pages/Viager';
import CessionParts from './pages/CessionParts';
import QuotesParts from './pages/QuotesParts';
import Bandeau from './components/Bandeau';
import { useTheme } from './components/ui';
import { VERSION } from './config';

type Lien = { to: string; label: string; icon: typeof Calculator; end?: boolean };

const LIENS: { section: string | null; items: Lien[] }[] = [
  { section: null, items: [
    { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    { to: '/dossiers', label: 'Dossiers', icon: FolderOpen },
    { to: '/delais', label: 'Délais', icon: CalendarClock },
  ] },
  { section: 'Immobilier', items: [
    { to: '/frais', label: "Frais d'acquisition", icon: Calculator },
    { to: '/frais-actes', label: "Frais d'actes", icon: Receipt },
    { to: '/plus-value', label: 'Plus-value immobilière', icon: TrendingUp },
    { to: '/prorata', label: 'Prorata taxe foncière', icon: Percent },
    { to: '/viager', label: 'Viager', icon: Hourglass },
    { to: '/cession-parts', label: 'Cession de parts', icon: Building2 },
  ] },
  { section: 'Famille', items: [
    { to: '/heritiers', label: 'Qui hérite ?', icon: GitFork },
    { to: '/quotes-parts', label: "Quotes-parts d'un bien", icon: PieChart },
    { to: '/succession', label: 'Succession & donation', icon: Users },
  ] },
  { section: 'Rédaction', items: [{ to: '/actes', label: 'Actes & courriers', icon: FileSignature }] },
  { section: 'Aide', items: [
    { to: '/retour', label: 'Signaler / suggérer', icon: MessageSquareWarning },
    { to: '/a-propos', label: 'À propos', icon: Info },
    { to: '/parametres', label: 'Paramètres', icon: Settings },
  ] },
];

function Marque() {
  return (
    <>
      <img className="brand-mark" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={38} height={38} />
      <div>
        <div className="brand-name">Assistant Notariat</div>
        <div className="brand-sub">Outil gratuit pour les clercs</div>
      </div>
    </>
  );
}

function Coquille() {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [theme, setTheme] = useTheme();
  const location = useLocation();

  useEffect(() => {
    setMenuOuvert(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="layout">
      <div className="topbar">
        <button onClick={() => setMenuOuvert(true)} aria-label="Ouvrir le menu"><Menu size={22} /></button>
        <div className="row" style={{ gap: 10 }}><Marque /></div>
      </div>
      <div className={`overlay ${menuOuvert ? 'ouvert' : ''}`} onClick={() => setMenuOuvert(false)} />

      <aside className={`sidebar ${menuOuvert ? 'ouvert' : ''}`}>
        <div className="brand">
          <Marque />
          {menuOuvert && (
            <button className="ghost icone" style={{ marginLeft: 'auto', color: 'var(--sidebar-ink)' }} onClick={() => setMenuOuvert(false)} aria-label="Fermer le menu">
              <X size={18} />
            </button>
          )}
        </div>
        <nav className="nav">
          {LIENS.map((groupe, i) => (
            <div key={i} style={{ display: 'contents' }}>
              {groupe.section && <div className="nav-section">{groupe.section}</div>}
              {groupe.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end}>
                  <Icon size={18} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="version"><HeartHandshake size={12} style={{ verticalAlign: -1 }} /> v{VERSION.split(' ')[0]}</span>
          <div className="theme-switch" role="group" aria-label="Thème">
            <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')} title="Clair" aria-label="Thème clair"><Sun size={14} /></button>
            <button className={theme === 'auto' ? 'on' : ''} onClick={() => setTheme('auto')} title="Automatique" aria-label="Thème automatique"><Monitor size={14} /></button>
            <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')} title="Sombre" aria-label="Thème sombre"><Moon size={14} /></button>
          </div>
        </div>
      </aside>

      <main>
        <div className="page">
          <Bandeau />
          <Routes>
            <Route path="/" element={<Accueil />} />
            <Route path="/dossiers" element={<Dossiers />} />
            <Route path="/dossiers/:id" element={<DossierDetail />} />
            <Route path="/frais" element={<FraisAcquisition />} />
            <Route path="/succession" element={<Succession />} />
            <Route path="/actes" element={<Actes />} />
            <Route path="/parametres" element={<Parametres />} />
            <Route path="/retour" element={<Retour />} />
            <Route path="/delais" element={<Delais />} />
            <Route path="/plus-value" element={<PlusValue />} />
            <Route path="/heritiers" element={<Heritiers />} />
            <Route path="/prorata" element={<Prorata />} />
            <Route path="/frais-actes" element={<FraisActes />} />
            <Route path="/viager" element={<Viager />} />
            <Route path="/cession-parts" element={<CessionParts />} />
            <Route path="/quotes-parts" element={<QuotesParts />} />
            <Route path="/a-propos" element={<APropos />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Coquille />
    </HashRouter>
  );
}

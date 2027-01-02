import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import Explorer from './Explorer';
import Portfolio from './Portfolio';
import dashboard from './.snapshots/dashboard.json';
import mark from './static/favicon.svg';

const pdf = new URL('./docs/assets/Andrew-Findlay-CV.pdf', import.meta.url).href;
const themeKey = 'careeros-theme-mode';

export default function App() {
  const [exploring, setExploring] = useState(false);
  const [overviewKey, setOverviewKey] = useState(0);
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem(themeKey) === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    const mode = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#20211e' : '#f7f4eb');
    try { localStorage.setItem(themeKey, mode); } catch { /* Storage may be disabled. */ }
  }, [dark]);

  function showOverview() {
    setOverviewKey(key => key + 1);
    setExploring(true);
    requestAnimationFrame(() => document.getElementById('cv-heading')?.focus());
  }

  return (
    <div className="folio">
      <header className="mast">
        <img width="54" height="40" src={mark} alt="" />
        <span>{dashboard.person.location.replace(' United Kingdom', ', UK')}</span>
        <nav aria-label="Portfolio views">
          <button aria-pressed={!exploring} onClick={() => setExploring(false)}>Home</button>
          <button aria-pressed={exploring} onClick={() => setExploring(true)}>Data Explorer</button>
          <a href={pdf} download="Andrew-Findlay-CV.pdf">PDF CV <span aria-hidden="true">↓</span></a>
        </nav>
        <button className="theme" aria-label={dark ? 'Light' : 'Dark'} onClick={() => setDark(!dark)}>
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main>
        {!exploring && <Portfolio explore={showOverview} />}
        <Explorer key={overviewKey} active={exploring} />
      </main>
    </div>
  );
}

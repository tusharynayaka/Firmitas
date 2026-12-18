import { useState, useEffect } from 'react';
import { Navbar } from './components/common/Navbar';
import { BeamCalculator } from './components/beam/BeamCalculator';
import { TrussCalculator } from './components/truss/TrussCalculator';

type Theme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'firmitas-theme';

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'beam' | 'truss'>('beam');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen bg-surface text-text flex flex-col font-sans">
      <Navbar activeTab={activeTab} onChangeTab={setActiveTab} theme={theme} onToggleTheme={toggleTheme} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-3">
        <div className="mb-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-border pb-2">
          <h1 className="text-lg font-semibold tracking-tight text-text">
            {activeTab === 'beam' ? 'Beam Analysis' : 'Truss Analysis'}
          </h1>
          <p className="text-muted text-xs">
            {activeTab === 'beam'
              ? 'Calculate shear, moment, and deflection for continuous beams.'
              : 'Analyze internal forces and reactions for 2D trusses.'}
          </p>
        </div>

        {/* {activeTab === 'beam' ? <BeamCalculator /> : <TrussCalculator />} */}
        <BeamCalculator />
      </main>

      <footer className="bg-panel border-t border-border mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-center text-muted text-[11px] leading-relaxed">
          <p>
            For educational and preliminary design use only. Verify all results with secondary methods.{' '}
            <br />
            Not intended to replace certified engineering software.
          </p>
        </div>
      </footer>
    </div>
  );
}

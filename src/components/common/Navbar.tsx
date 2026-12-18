import { FC } from 'react';
import { Sun, Moon } from 'lucide-react';

interface NavbarProps {
  activeTab: 'beam' | 'truss';
  onChangeTab: (tab: 'beam' | 'truss') => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Navbar: FC<NavbarProps> = ({ activeTab, onChangeTab, theme, onToggleTheme }) => {
  return (
    <header className="bg-panel border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between h-12 items-center gap-4">
          <div className="flex items-center gap-2.5">
            <svg
              className="w-5 h-5 text-accent shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="square"
                strokeLinejoin="miter"
                strokeWidth="1.75"
                d="M3 10h18M3 14h18M6 14v5M18 14v5M12 4v6"
              />
            </svg>
            <span className="font-semibold text-sm tracking-tight text-text">Firmitas</span>
            <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-widest text-muted border-l border-border pl-2.5">
              Structural Analysis
            </span>
          </div>

          <div className="flex items-center gap-2">
            <nav aria-label="Calculators" className="flex gap-1 bg-surface p-0.5 rounded-sm border border-border">
              <button
                type="button"
                onClick={() => onChangeTab('beam')}
                className={`px-3 py-1 rounded-sm transition-colors duration-150 text-xs font-medium cursor-pointer ${
                  activeTab === 'beam'
                    ? 'bg-accent-subtle text-accent border border-accent-border'
                    : 'text-muted border border-transparent hover:text-text hover:bg-subtle'
                }`}
              >
                Beam Calculator
              </button>
              {/*
              <button
                type="button"
                onClick={() => onChangeTab('truss')}
                className={`px-3 py-1 rounded-sm transition-colors duration-150 text-xs font-medium cursor-pointer ${
                  activeTab === 'truss'
                    ? 'bg-accent-subtle text-accent border border-accent-border'
                    : 'text-muted border border-transparent hover:text-text hover:bg-subtle'
                }`}
              >
                Truss Calculator
              </button>
              */}
            </nav>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-1.5 rounded-sm border border-border bg-surface text-muted hover:text-text hover:border-border-strong transition-colors duration-150 cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

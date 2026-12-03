import {useEffect, useMemo, useState} from 'react';
import {GamePlayerModal} from './components/GamePlayerModal';
import {GamesLibrary} from './components/GamesLibrary';
import {JsonLibraryManager} from './components/JsonLibraryManager';
import {WebBrowser} from './components/WebBrowser';

const CUSTOM_GAMES_KEY = 'arcade_deck_custom_games';

export default function App() {
  const [activeTab, setActiveTab] = useState('games');
  const [baseGames, setBaseGames] = useState([]);
  const [customGames, setCustomGames] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_GAMES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeGame, setActiveGame] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGames() {
      try {
        const res = await fetch('./games.json');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!cancelled) {
          setBaseGames(Array.isArray(data) ? data : []);
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? `Could not load games.json (${err.message}).`
              : 'Could not load games.json.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchGames();
    return () => {
      cancelled = true;
    };
  }, []);

  const allGames = useMemo(() => [...baseGames, ...customGames], [baseGames, customGames]);

  const handleAddCustomGame = (entry) => {
    const next = [...customGames, entry];
    setCustomGames(next);
    try {
      localStorage.setItem(CUSTOM_GAMES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setActiveTab('games');
  };

  const handleRemoveCustomGame = (id) => {
    const next = customGames.filter((g) => g.id !== id);
    setCustomGames(next);
    try {
      localStorage.setItem(CUSTOM_GAMES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const launchRandomGame = () => {
    if (allGames.length === 0) return;
    const pick = allGames[Math.floor(Math.random() * allGames.length)];
    setActiveGame(pick);
  };

  const navItems = [
    {id: 'games', label: 'Games'},
    {id: 'browser', label: 'Web Browser'},
    {id: 'library', label: 'JSON Library'},
  ];

  return (
    <div className="min-h-screen bg-[#0B111E] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 border-b border-[#243047] bg-[#0B111E]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6">
          <a
            href="#games"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('games');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0 sm:text-xl"
          >
            Arcade Deck
          </a>

          <nav className="flex items-center gap-4 sm:gap-6" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-[#F59E0B] text-[#F1F5F9]'
                      : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={launchRandomGame}
            disabled={allGames.length === 0}
            className="min-h-[38px] rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#0B111E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#FBBF24] disabled:opacity-40"
          >
            Random Game
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-6 py-8">
        {activeTab === 'games' && (
          <GamesLibrary
            games={allGames}
            loading={loading}
            error={loadError}
            onPlayGame={setActiveGame}
            onRemoveCustomGame={handleRemoveCustomGame}
          />
        )}

        {activeTab === 'browser' && <WebBrowser />}

        {activeTab === 'library' && (
          <JsonLibraryManager
            games={allGames}
            onAddCustomGame={handleAddCustomGame}
          />
        )}
      </main>

      <GamePlayerModal game={activeGame} onClose={() => setActiveGame(null)} />
    </div>
  );
}

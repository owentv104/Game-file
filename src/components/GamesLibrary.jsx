import {useEffect, useMemo, useState} from 'react';
import {ChevronLeft, ChevronRight, Play, Search, Trash2, X} from 'lucide-react';
import {GameCoverVisual} from './GameCoverVisual';

const PAGE_SIZE = 24;

export function GamesLibrary({
  games,
  loading,
  error,
  onPlayGame,
  onRemoveCustomGame,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(games.map((g) => g.category)));
    return ['All', ...unique];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((game) => {
      const matchesCat = activeCategory === 'All' || game.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.controls.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q)
      );
    });
  }, [games, searchQuery, activeCategory]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, activeCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredGames.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const visibleGames = useMemo(() => {
    if (showAll) return filteredGames;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredGames.slice(start, start + PAGE_SIZE);
  }, [filteredGames, safePage, showAll]);

  const startNum = filteredGames.length === 0 ? 0 : showAll ? 1 : (safePage - 1) * PAGE_SIZE + 1;
  const endNum = showAll ? filteredGames.length : Math.min(safePage * PAGE_SIZE, filteredGames.length);

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-balance font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
            Unblocked HTML5 Arcade
          </h1>
          <p className="text-[15px] leading-relaxed text-[#94A3B8]">
            Play online multiplayer favorites and pure JavaScript arcade games stored as iframe entries inside{' '}
            <code className="font-mono text-xs text-[#CBD5E1]">games.json</code>.
          </p>
        </div>

        <p className="font-mono text-xs tabular-nums text-[#94A3B8]">
          Showing {startNum}–{endNum} of {filteredGames.length} games ({games.length} total)
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games or controls..."
            aria-label="Search games"
            className="h-10 w-full rounded-lg border border-[#243047] bg-[#141C2F] pr-9 pl-10 text-sm text-[#F1F5F9] placeholder-[#64748B] transition-colors focus:border-[#F59E0B] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#243047] bg-[#141C2F] p-1"
          role="tablist"
          aria-label="Filter games by category"
        >
          {categories.map((category) => {
            const active = category === activeCategory;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`min-h-[34px] rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F59E0B] text-[#0B111E]'
                    : 'text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F1F5F9]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({length: 8}).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-xl border border-[#243047] bg-[#141C2F]"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-[#7F1D1D] bg-[#141C2F] p-6 text-sm text-[#FCA5A5]">
          {error}
        </div>
      )}

      {!loading && !error && filteredGames.length === 0 && (
        <div className="rounded-xl border border-[#243047] bg-[#141C2F] p-10 text-center">
          <p className="text-sm text-[#CBD5E1]">No games matched your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
            }}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#243047] bg-[#0B111E] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#F59E0B]"
          >
            Reset Filters
          </button>
        </div>
      )}

      {!loading && !error && visibleGames.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleGames.map((game) => (
              <article
                key={game.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#243047] bg-[#141C2F] transition-colors duration-150 hover:border-[#F59E0B]/70"
              >
                <GameCoverVisual
                  id={game.id}
                  title={game.title}
                  category={game.category}
                  coverImage={game.coverImage}
                  accentColor={game.accentColor}
                />

                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-display text-lg font-bold leading-snug text-[#F1F5F9]">
                    {game.title}
                  </h2>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[#94A3B8]">
                    <span>{game.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{game.controls}</span>
                  </div>

                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#CBD5E1] line-clamp-2">
                    {game.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayGame(game)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-sm font-semibold text-[#0B111E] whitespace-nowrap transition-colors hover:bg-[#FBBF24]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Play
                    </button>

                    {game.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomGame(game.id)}
                        aria-label={`Remove ${game.title}`}
                        title="Remove custom game"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#94A3B8] transition-colors hover:border-[#EF4444] hover:text-[#EF4444]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredGames.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#243047] pt-6">
              <div className="flex items-center gap-2">
                {!showAll && (
                  <>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({top: 0, behavior: 'smooth'});
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#141C2F] px-3.5 py-2 text-xs font-semibold text-[#F1F5F9] whitespace-nowrap transition-colors hover:border-[#F59E0B] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </button>

                    <span className="px-2 font-mono text-xs tabular-nums text-[#94A3B8]">
                      Page {safePage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({top: 0, behavior: 'smooth'});
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#141C2F] px-3.5 py-2 text-xs font-semibold text-[#F1F5F9] whitespace-nowrap transition-colors hover:border-[#F59E0B] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#243047] bg-[#141C2F] px-4 py-2 text-xs font-semibold text-[#CBD5E1] whitespace-nowrap transition-colors hover:border-[#F59E0B] hover:text-white"
              >
                {showAll ? `Paginate (${PAGE_SIZE} per page)` : `Show All ${filteredGames.length} Games`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

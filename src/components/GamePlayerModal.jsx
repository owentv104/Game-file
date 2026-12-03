import {useEffect, useMemo, useRef, useState} from 'react';
import {ExternalLink, Maximize2, Minimize2, RotateCcw, Shield, X} from 'lucide-react';
import {parseGameIframe} from '../utils/iframeParser';

export function GamePlayerModal({game, onClose}) {
  const modalRef = useRef(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [proxyAvailable, setProxyAvailable] = useState(true);
  const [useProxy, setUseProxy] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const parsed = useMemo(() => (game ? parseGameIframe(game.iframe) : null), [game]);

  useEffect(() => {
    let cancelled = false;
    fetch('./api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && (!data || !data.ok)) {
          setProxyAvailable(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProxyAvailable(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUseProxy(false);
    setReloadNonce(0);
  }, [game?.id]);

  useEffect(() => {
    if (!game) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game, onClose]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!game) return null;

  const toggleFullscreen = async () => {
    if (!modalRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await modalRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in restricted frame
    }
  };

  const effectiveSrc = parsed
    ? parsed.isExternal && proxyAvailable && useProxy
      ? `./api/proxy?url=${encodeURIComponent(parsed.src)}`
      : parsed.src
    : '';

  const sandboxPolicy =
    parsed?.isExternal && proxyAvailable && useProxy
      ? 'allow-scripts allow-forms allow-popups'
      : 'allow-scripts allow-same-origin allow-forms allow-popups';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#243047] bg-[#141C2F] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#243047] px-5 py-3">
          <div className="min-w-0">
            <h2 id="game-modal-title" className="truncate font-display text-lg font-bold text-[#F1F5F9]">
              {game.title}
            </h2>
            <p className="truncate text-xs text-[#94A3B8]">
              {game.category}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {game.controls}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {parsed?.isExternal && proxyAvailable && (
              <button
                type="button"
                onClick={() => setUseProxy((prev) => !prev)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  useProxy
                    ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#34D399]'
                    : 'border-[#243047] bg-[#0B111E] text-[#CBD5E1] hover:border-[#475569]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                {useProxy ? 'Proxy Active' : 'Use Proxy'}
              </button>
            )}

            {parsed?.isExternal && (
              <a
                href={parsed.src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#0B111E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] whitespace-nowrap shrink-0 transition-colors hover:border-[#475569] hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                New Tab
              </a>
            )}

            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#0B111E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] whitespace-nowrap shrink-0 transition-colors hover:border-[#475569] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restart
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#0B111E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] whitespace-nowrap shrink-0 transition-colors hover:border-[#475569] hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#EF4444]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-[#070B14]">
          {parsed ? (
            <iframe
              key={`${game.id}-${useProxy}-${reloadNonce}`}
              src={effectiveSrc}
              title={parsed.title || game.title}
              sandbox={sandboxPolicy}
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#94A3B8]">
              Invalid iframe entry in games.json. Ensure the iframe tag includes a valid http(s) or local src URL.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  ExternalLink,
  Globe,
  Home,
  Maximize2,
  Minimize2,
  RotateCw,
  Shield,
  Trash2,
} from 'lucide-react';

const DEFAULT_HOME = 'https://en.wikipedia.org';
const BOOKMARKS_KEY = 'arcade_deck_browser_bookmarks';

const DEFAULT_BOOKMARKS = [
  {label: 'Wikipedia', url: 'https://en.wikipedia.org'},
  {label: 'DuckDuckGo', url: 'https://html.duckduckgo.com/html/'},
  {label: 'Internet Archive', url: 'https://archive.org'},
  {label: 'Hacker News', url: 'https://news.ycombinator.com'},
  {label: 'OpenStreetMap', url: 'https://www.openstreetmap.org'},
  {label: 'MDN Docs', url: 'https://developer.mozilla.org'},
];

function normalizeBrowserInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_HOME;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[^\s]+\.[^\s]{2,}/i.test(trimmed) && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return `https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;
}

function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function WebBrowser() {
  const shellRef = useRef(null);
  const [history, setHistory] = useState([DEFAULT_HOME]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [addressInput, setAddressInput] = useState(DEFAULT_HOME);
  const [proxyAvailable, setProxyAvailable] = useState(true);
  const [proxyMode, setProxyMode] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageTitle, setPageTitle] = useState('Wikipedia');
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_BOOKMARKS;
  });

  const currentUrl = history[historyIndex] || DEFAULT_HOME;

  useEffect(() => {
    let cancelled = false;
    fetch('./api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && (!data || !data.ok)) {
          setProxyAvailable(false);
          setProxyMode(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProxyAvailable(false);
          setProxyMode(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleMessage = (event) => {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.type !== 'arcade-proxy-nav') return;
      if (typeof data.url !== 'string' || !isSafeHttpUrl(data.url)) return;

      if (typeof data.title === 'string' && data.title.trim()) {
        setPageTitle(data.title.trim());
      }

      setAddressInput(data.url);
      setHistory((prev) => {
        if (prev[historyIndex] === data.url) return prev;
        const next = prev.slice(0, historyIndex + 1);
        next.push(data.url);
        setHistoryIndex(next.length - 1);
        return next;
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [historyIndex]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const saveBookmarks = (next) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const navigateTo = (rawInput) => {
    const normalized = normalizeBrowserInput(rawInput);
    if (!isSafeHttpUrl(normalized)) return;

    setAddressInput(normalized);
    setPageTitle(normalized);
    setHistory((prev) => {
      if (prev[historyIndex] === normalized) {
        setReloadNonce((n) => n + 1);
        return prev;
      }
      const next = prev.slice(0, historyIndex + 1);
      next.push(normalized);
      setHistoryIndex(next.length - 1);
      return next;
    });
  };

  const goBack = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setAddressInput(history[nextIdx]);
  };

  const goForward = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setAddressInput(history[nextIdx]);
  };

  const addBookmark = () => {
    if (!isSafeHttpUrl(currentUrl)) return;
    if (bookmarks.some((b) => b.url === currentUrl)) return;
    let label = pageTitle;
    try {
      if (!label || label === currentUrl) {
        label = new URL(currentUrl).hostname.replace(/^www\./, '');
      }
    } catch {
      label = 'Bookmark';
    }
    const shortLabel = label.length > 22 ? `${label.slice(0, 22)}...` : label;
    saveBookmarks([...bookmarks, {label: shortLabel, url: currentUrl}]);
  };

  const removeBookmark = (url) => {
    saveBookmarks(bookmarks.filter((b) => b.url !== url));
  };

  const toggleFullscreen = async () => {
    if (!shellRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await shellRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable
    }
  };

  const frameSrc =
    proxyAvailable && proxyMode
      ? `./api/proxy?url=${encodeURIComponent(currentUrl)}`
      : currentUrl;

  const sandboxPolicy =
    proxyAvailable && proxyMode
      ? 'allow-scripts allow-forms allow-popups'
      : 'allow-scripts allow-same-origin allow-forms allow-popups';

  const isBookmarked = bookmarks.some((b) => b.url === currentUrl);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-balance font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
            Built-In Web Browser
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Browse websites or search the web directly inside the sandboxed viewport.
          </p>
        </div>
        <span className="truncate font-mono text-xs text-[#94A3B8] sm:max-w-xs">
          {pageTitle}
        </span>
      </div>

      <div
        ref={shellRef}
        className="flex h-[calc(100vh-14rem)] min-h-[520px] flex-col overflow-hidden rounded-xl border border-[#243047] bg-[#141C2F]"
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-[#243047] p-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={goBack}
              disabled={historyIndex <= 0}
              aria-label="Back"
              title="Back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#475569] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={historyIndex >= history.length - 1}
              aria-label="Forward"
              title="Forward"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#475569] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              aria-label="Reload page"
              title="Reload"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#475569]"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo(DEFAULT_HOME)}
              aria-label="Home"
              title="Home"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#475569]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTo(addressInput);
            }}
            className="flex min-w-[220px] flex-1 items-center gap-2"
          >
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Enter URL (e.g. wikipedia.org) or search term..."
              aria-label="Web address or search query"
              className="h-10 flex-1 rounded-lg border border-[#243047] bg-[#0B111E] px-3.5 font-mono text-xs text-[#F1F5F9] placeholder-[#64748B] transition-colors focus:border-[#F59E0B] focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-lg bg-[#F59E0B] px-4 text-sm font-semibold text-[#0B111E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#FBBF24]"
            >
              Go
            </button>
          </form>

          <div className="flex items-center gap-1.5 shrink-0">
            {proxyAvailable && (
              <button
                type="button"
                onClick={() => setProxyMode((p) => !p)}
                title="Toggle server proxy for sites that restrict iframe embedding"
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  proxyMode
                    ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#34D399]'
                    : 'border-[#243047] bg-[#0B111E] text-[#CBD5E1] hover:border-[#475569]'
                }`}
              >
                {proxyMode ? (
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {proxyMode ? 'Proxy Mode' : 'Direct Mode'}
              </button>
            )}

            <button
              type="button"
              onClick={addBookmark}
              disabled={isBookmarked}
              title={isBookmarked ? 'Already bookmarked' : 'Bookmark this page'}
              aria-label="Bookmark current page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#F59E0B] disabled:opacity-40"
            >
              <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              title="Fullscreen"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243047] bg-[#0B111E] text-[#CBD5E1] transition-colors hover:border-[#475569]"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <a
              href={isSafeHttpUrl(currentUrl) ? currentUrl : DEFAULT_HOME}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#243047] bg-[#0B111E] px-3 text-xs font-medium text-[#CBD5E1] whitespace-nowrap shrink-0 transition-colors hover:border-[#475569] hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              New Tab
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#243047] bg-[#0E1525] px-3 py-2 text-xs">
          <span className="text-[#64748B]">Bookmarks:</span>
          {bookmarks.map((bm) => (
            <div key={bm.url} className="inline-flex items-center rounded-md border border-[#243047] bg-[#141C2F]">
              <button
                type="button"
                onClick={() => navigateTo(bm.url)}
                className="px-2.5 py-1 text-xs font-medium text-[#CBD5E1] whitespace-nowrap hover:text-[#F59E0B]"
              >
                {bm.label}
              </button>
              {!DEFAULT_BOOKMARKS.some((d) => d.url === bm.url) && (
                <button
                  type="button"
                  onClick={() => removeBookmark(bm.url)}
                  aria-label={`Remove ${bm.label} bookmark`}
                  className="border-l border-[#243047] px-1.5 py-1 text-[#64748B] hover:text-[#EF4444]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="relative flex-1 bg-white">
          <iframe
            key={`${frameSrc}-${reloadNonce}`}
            src={frameSrc}
            title="Built-in Web Browser Viewport"
            sandbox={sandboxPolicy}
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </section>
  );
}

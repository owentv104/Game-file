import {useState} from 'react';
import {Check, Copy, Download, Plus} from 'lucide-react';
import {parseGameIframe} from '../utils/iframeParser';

export function JsonLibraryManager({games, onAddCustomGame}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Sports');
  const [controls, setControls] = useState('WASD / Arrow Keys');
  const [description, setDescription] = useState('');
  const [iframeCode, setIframeCode] = useState('');
  const [formError, setFormError] = useState(null);
  const [copied, setCopied] = useState(false);

  const exportableJson = JSON.stringify(
    games.map(({isCustom: _isCustom, ...rest}) => rest),
    null,
    2,
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Please enter a game title.');
      return;
    }

    const parsed = parseGameIframe(iframeCode);
    if (!parsed) {
      setFormError(
        'Enter a valid <iframe> HTML tag with an http://, https://, or / local src URL.',
      );
      return;
    }

    const idSlug = `${trimmedTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    onAddCustomGame({
      id: idSlug,
      title: trimmedTitle,
      category: category.trim() || 'Arcade',
      controls: controls.trim() || 'Keyboard / Mouse',
      description:
        description.trim() || `Embedded HTML5 game loaded from ${parsed.src}.`,
      accentColor: '#F59E0B',
      iframe: `<iframe src="${parsed.src}" title="${trimmedTitle.replace(/"/g, '&quot;')}" allowfullscreen loading="lazy"></iframe>`,
      isCustom: true,
    });

    setTitle('');
    setDescription('');
    setIframeCode('');
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportableJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadJson = () => {
    const blob = new Blob([exportableJson], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'games.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-balance font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
          JSON Game Manifest
        </h1>
        <p className="text-sm leading-relaxed text-[#94A3B8]">
          Each game is stored as an <code className="font-mono text-xs text-[#CBD5E1]">&lt;iframe&gt;</code>{' '}
          entry in <code className="font-mono text-xs text-[#CBD5E1]">public/games.json</code>. Add new
          entries below or export an updated JSON file.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#243047] bg-[#141C2F] p-6 lg:col-span-5"
        >
          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">Add Game Iframe</h2>

          <div>
            <label htmlFor="game-title" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
              Title
            </label>
            <input
              id="game-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Retro Bowl"
              className="h-10 w-full rounded-lg border border-[#243047] bg-[#0B111E] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-category" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Category
              </label>
              <select
                id="game-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#243047] bg-[#0B111E] px-3 text-sm text-[#F1F5F9] focus:border-[#F59E0B] focus:outline-none"
              >
                <option value="Sports">Sports</option>
                <option value="Racing">Racing</option>
                <option value="Multiplayer">Multiplayer</option>
                <option value="Action">Action</option>
                <option value="Arcade">Arcade</option>
                <option value="Puzzle">Puzzle</option>
                <option value="Maze">Maze</option>
                <option value="Strategy">Strategy</option>
              </select>
            </div>

            <div>
              <label htmlFor="game-controls" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Controls
              </label>
              <input
                id="game-controls"
                type="text"
                value={controls}
                onChange={(e) => setControls(e.target.value)}
                placeholder="Arrow Keys"
                className="h-10 w-full rounded-lg border border-[#243047] bg-[#0B111E] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="game-desc" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
              Description
            </label>
            <input
              id="game-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description of the objective..."
              className="h-10 w-full rounded-lg border border-[#243047] bg-[#0B111E] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="game-iframe" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
              Iframe Tag
            </label>
            <textarea
              id="game-iframe"
              rows={3}
              value={iframeCode}
              onChange={(e) => setIframeCode(e.target.value)}
              placeholder='<iframe src="https://example.com/game/" title="Game"></iframe>'
              className="w-full rounded-lg border border-[#243047] bg-[#0B111E] p-3 font-mono text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          {formError && (
            <p className="text-xs text-[#FCA5A5]" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-sm font-semibold text-[#0B111E] transition-colors hover:bg-[#FBBF24]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add to Library
          </button>
        </form>

        <div className="flex flex-col overflow-hidden rounded-xl border border-[#243047] bg-[#141C2F] lg:col-span-7">
          <div className="flex items-center justify-between gap-4 border-b border-[#243047] px-5 py-3.5">
            <span className="font-mono text-xs text-[#CBD5E1]">
              games.json ({games.length} entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyJson}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#243047] bg-[#0B111E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#475569] hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-semibold text-[#0B111E] hover:bg-[#FBBF24]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download JSON
              </button>
            </div>
          </div>

          <pre className="max-h-[460px] flex-1 overflow-auto bg-[#090E19] p-5 font-mono text-xs leading-relaxed text-[#CBD5E1]">
            {exportableJson}
          </pre>
        </div>
      </div>
    </section>
  );
}

'use client';

/**
 * Staff editor for a lesson's Markdown overview (feature F-1): upload a .md file or write in the
 * box, preview exactly what students see, then save. Students read it in the lesson's Overview tab.
 */
import { useEffect, useRef, useState } from 'react';
import { Eye, FileUp, ListChecks, Loader2, Pencil, Save, Trash2, X } from 'lucide-react';
import { LessonMarkdown } from '@/components/lesson/markdown-content';

const MAX_CHARS = 100_000;
const MAX_FILE_BYTES = 400 * 1024;

const EXAMPLE = `# What you will build

By the end of this lesson you will have a working **login form** connected to the API.

> [!TIP]
> Keep the starter files from the Resources tab open while you follow along.

## Steps

1. Create the form component.
2. Add validation for the email and password.
3. Send the request and handle errors.
4. Show a success message.

## Key terms

| Term | Meaning |
|------|---------|
| State | Data a component remembers |
| Props | Data passed into a component |

## How the request flows

\`\`\`mermaid
flowchart LR
  A[Form] -->|submit| B(Validate)
  B -->|ok| C[API request]
  B -->|error| A
  C --> D{Response}
  D -->|200| E[Success]
  D -->|4xx| A
\`\`\`

## Checklist

- [ ] Form renders
- [ ] Errors show under each field
- [ ] Success message appears

\`\`\`js
const res = await fetch('/api/login', { method: 'POST', body: JSON.stringify(data) });
\`\`\`
`;

export function LessonOverviewEditor({
  lessonId,
  lessonTitle,
  onClose,
}: {
  lessonId: string;
  lessonTitle: string;
  onClose: () => void;
}) {
  const [markdown, setMarkdown] = useState('');
  const [saved, setSaved] = useState('');
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/lessons/${encodeURIComponent(lessonId)}/overview`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!active) return;
        if (!r.ok) {
          setMessage({ kind: 'error', text: data.error || 'Could not load the overview' });
          return;
        }
        setMarkdown(data.markdown || '');
        setSaved(data.markdown || '');
      })
      .catch(() => active && setMessage({ kind: 'error', text: 'Network error loading the overview' }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [lessonId]);

  const dirty = markdown !== saved;
  const tooLong = markdown.length > MAX_CHARS;

  const close = () => {
    if (dirty && !window.confirm('Discard unsaved changes to this overview?')) return;
    onClose();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name)) {
      setMessage({ kind: 'error', text: 'Choose a .md, .markdown or .txt file' });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setMessage({ kind: 'error', text: 'File is larger than 400 KB' });
      return;
    }
    if (markdown.trim() && !window.confirm(`Replace the current text with ${file.name}?`)) return;
    setMarkdown(await file.text());
    setMode('preview');
    setMessage({ kind: 'ok', text: `Loaded ${file.name}. Check the preview, then save.` });
  };

  const save = async (text: string) => {
    setSaving(true);
    setMessage(null);
    try {
      const r = await fetch(`/api/admin/lessons/${encodeURIComponent(lessonId)}/overview`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markdown: text }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Save failed');
      setMarkdown(data.markdown || '');
      setSaved(data.markdown || '');
      setMessage({ kind: 'ok', text: data.markdown ? 'Overview saved. Students see it now.' : 'Overview removed.' });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6" role="dialog" aria-modal="true">
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-container border border-white/10 bg-page shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          <div className="min-w-0">
            <p className="text-label tracking-normal font-bold uppercase text-white/50">Lesson overview (Markdown)</p>
            <h3 className="truncate text-sm font-bold text-white">{lessonTitle}</h3>
          </div>
          <button type="button" onClick={close} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 py-2.5">
          <div className="flex rounded-lg border border-white/10 p-0.5">
            {(['write', 'preview'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold ${mode === m ? 'bg-sky/20 text-sky' : 'text-white/60 hover:text-white'}`}
              >
                {m === 'write' ? <Pencil size={12} /> : <Eye size={12} />}
                {m === 'write' ? 'Write' : 'Preview'}
              </button>
            ))}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            className="hidden"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1 text-xs font-bold text-white/75 hover:bg-white/10"
          >
            <FileUp size={12} /> Upload .md file
          </button>
          <button
            type="button"
            onClick={() => {
              if (markdown.trim() && !window.confirm('Replace the current text with the example?')) return;
              setMarkdown(EXAMPLE);
              setMode('preview');
            }}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1 text-xs font-bold text-white/75 hover:bg-white/10"
          >
            <ListChecks size={12} /> Insert example
          </button>
          <span className={`ml-auto font-mono text-xs ${tooLong ? 'text-brand-coral' : 'text-white/45'}`}>
            {markdown.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </span>
        </div>

        <div className="min-h-[50vh] flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-xs text-white/60">
              <Loader2 size={14} className="animate-spin" /> Loading…
            </div>
          ) : mode === 'write' ? (
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              spellCheck
              placeholder={'# Lesson title\n\nWrite the lesson overview in Markdown, or upload a .md file.\n\nUse ```mermaid blocks for diagrams and charts.'}
              className="h-full min-h-[50vh] w-full resize-none bg-black/30 p-5 font-mono text-xs leading-relaxed text-white/85 outline-none"
            />
          ) : (
            <div className="p-5 sm:p-6">
              {markdown.trim() ? <LessonMarkdown markdown={markdown} /> : <p className="text-xs text-white/50">Nothing to preview yet.</p>}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-5 py-3">
          <p className="min-w-0 flex-1 text-xs">
            {message ? (
              <span className={message.kind === 'ok' ? 'text-sky' : 'text-brand-coral'}>{message.text}</span>
            ) : (
              <span className="text-white/45">
                Headings, numbered steps, tables, checklists, images, code, callouts (<code>&gt; [!TIP]</code>) and
                <code> ```mermaid</code> diagrams.
              </span>
            )}
          </p>
          {saved && (
            <button
              type="button"
              disabled={saving}
              onClick={() => window.confirm('Remove this overview? Students will see the default text.') && save('')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white/60 hover:text-brand-coral disabled:opacity-50"
            >
              <Trash2 size={12} /> Remove
            </button>
          )}
          <button
            type="button"
            disabled={saving || loading || !dirty || tooLong}
            onClick={() => save(markdown)}
            className="flex items-center gap-1.5 rounded-lg bg-brand-coral px-4 py-1.5 text-xs font-bold text-brand-navy hover:bg-brand-coral-hover disabled:opacity-50"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} Save overview
          </button>
        </div>
      </div>
    </div>
  );
}

export default LessonOverviewEditor;

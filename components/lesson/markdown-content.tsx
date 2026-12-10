'use client';

/**
 * Renders a lesson overview written in Markdown (feature F-1).
 *
 * - GitHub-flavoured Markdown: headings, numbered steps, tables, checklists, strikethrough, links,
 *   images, inline code and code blocks.
 * - Callouts: a quote starting with [!NOTE], [!TIP], [!IMPORTANT], [!WARNING] or [!CAUTION].
 * - Diagrams and charts: ```mermaid code blocks (flowcharts, sequence, timelines, pie and
 *   xy/bar charts, mind maps ...). Mermaid is loaded only when a lesson has one.
 *
 * Safety: raw HTML in the Markdown is dropped (skipHtml, no rehype-raw), and react-markdown drops
 * unsafe link and image URLs (javascript:, data: ...). Mermaid runs with securityLevel 'strict'.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BRAND } from '@/lib/brand';

// Mermaid can't read CSS variables, so the brand palette is passed in directly.
const C = BRAND.colors;
const MERMAID_THEME = {
  darkMode: true,
  background: C.panel,
  fontFamily: 'inherit',
  fontSize: '14px',
  primaryColor: C.slate,
  primaryTextColor: C.white,
  primaryBorderColor: C.sky,
  secondaryColor: C.navy,
  tertiaryColor: C.panel,
  lineColor: C.sky,
  textColor: C.mist,
  mainBkg: C.slate,
  nodeBorder: C.sky,
  clusterBkg: C.navy,
  edgeLabelBackground: C.navy,
  titleColor: C.white,
  // Pie and chart series: alternate the brand colours.
  pie1: C.sky,
  pie2: C.coral,
  pie3: C.mist,
  pie4: C.slate,
  pie5: '#5C8FBF',
  pie6: '#B33A44',
  pieStrokeColor: C.panel,
  pieOuterStrokeColor: C.panel,
  pieTitleTextColor: C.white,
  pieSectionTextColor: C.navy,
  pieLegendTextColor: C.mist,
  xyChart: { backgroundColor: C.panel, titleColor: C.white, plotColorPalette: `${C.sky}, ${C.coral}, ${C.mist}` },
};

// ─── Callouts ([!NOTE] ...) as a tiny remark plugin ───────────────────────────
const CALLOUTS = {
  NOTE: { label: 'Note', cls: 'border-sky/40 bg-sky/10', title: 'text-sky' },
  TIP: { label: 'Tip', cls: 'border-brand-mist/40 bg-brand-mist/10', title: 'text-brand-mist' },
  IMPORTANT: { label: 'Important', cls: 'border-white/40 bg-white/[0.06]', title: 'text-white' },
  WARNING: { label: 'Warning', cls: 'border-brand-coral/40 bg-brand-coral/[0.06]', title: 'text-brand-coral' },
  CAUTION: { label: 'Caution', cls: 'border-brand-coral/70 bg-brand-coral/15', title: 'text-brand-coral' },
} as const;
type CalloutKind = keyof typeof CALLOUTS;

type MdNode = {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hProperties?: Record<string, unknown> };
};

function remarkCallouts() {
  const walk = (node: MdNode) => {
    if (node.type === 'blockquote') {
      const first = node.children?.[0];
      const text = first?.type === 'paragraph' ? first.children?.[0] : undefined;
      const match = text?.type === 'text' ? /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i.exec(text.value ?? '') : null;
      if (match && text) {
        text.value = (text.value ?? '').slice(match[0].length);
        node.data = { ...node.data, hProperties: { 'data-callout': match[1].toUpperCase() } };
      }
    }
    node.children?.forEach(walk);
  };
  return (tree: MdNode) => walk(tree);
}

// ─── Mermaid diagrams ─────────────────────────────────────────────────────────
function MermaidDiagram({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const id = `mmd-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: MERMAID_THEME });
        const { svg } = await mermaid.render(id, code);
        // Mermaid's own output, sanitised by Mermaid in strict mode.
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      } catch {
        document.getElementById(`d${id}`)?.remove(); // Mermaid leaves an error node behind
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, id]);

  if (error) {
    return (
      <pre className="my-4 overflow-x-auto rounded-xl border border-brand-coral/30 bg-black/40 p-4 text-xs text-white/70">
        <span className="mb-2 block font-sans font-bold text-brand-coral">This diagram could not be drawn.</span>
        {code}
      </pre>
    );
  }
  return (
    <div
      ref={ref}
      role="img"
      aria-label="Diagram"
      className="my-5 flex justify-center overflow-x-auto rounded-xl border border-white/10 bg-panel p-4 [&_svg]:h-auto [&_svg]:max-h-[420px] [&_svg]:max-w-full"
    >
      <span className="text-xs text-white/50">Loading diagram…</span>
    </div>
  );
}

// ─── Element styling ──────────────────────────────────────────────────────────
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return '';
}

const components: Components = {
  h1: ({ children }) => <h2 className="mt-8 mb-3 text-2xl font-bold text-white first:mt-0">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-7 mb-3 text-xl font-bold text-white first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-6 mb-2 text-lg font-bold text-white first:mt-0">{children}</h4>,
  h4: ({ children }) => <h5 className="mt-5 mb-2 text-base font-bold text-white/90">{children}</h5>,
  h5: ({ children }) => <h6 className="mt-4 mb-2 text-sm font-bold text-white/90">{children}</h6>,
  h6: ({ children }) => <h6 className="mt-4 mb-2 text-sm font-semibold text-white/80">{children}</h6>,
  p: ({ children }) => <p className="my-3 leading-relaxed text-white/75">{children}</p>,
  strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
  a: ({ href, children }) => {
    const external = Boolean(href && /^https?:\/\//i.test(href));
    return (
      <a
        href={href}
        className="font-semibold text-sky underline underline-offset-2 hover:text-white"
        {...(external ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
      >
        {children}
      </a>
    );
  },
  ul: ({ children, className }) => (
    <ul className={`my-3 space-y-1.5 pl-6 text-white/75 ${className?.includes('contains-task-list') ? 'list-none pl-1' : 'list-disc'}`}>
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol start={start} className="my-3 list-decimal space-y-1.5 pl-6 text-white/75 marker:font-bold marker:text-sky">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed [&>input]:mr-2 [&>input]:accent-sky">{children}</li>,
  blockquote: ({ children, node, ...rest }) => {
    const props = node?.properties as Record<string, unknown> | undefined;
    const kind = (props?.dataCallout ?? props?.['data-callout'] ?? (rest as Record<string, unknown>)['data-callout']) as
      | CalloutKind
      | undefined;
    if (kind && CALLOUTS[kind]) {
      const c = CALLOUTS[kind];
      return (
        <div className={`my-4 rounded-xl border-l-4 px-4 py-3 ${c.cls}`} role="note">
          <p className={`mb-1 text-xs font-bold uppercase tracking-wider ${c.title}`}>{c.label}</p>
          <div className="[&>p]:my-1">{children}</div>
        </div>
      );
    }
    return <blockquote className="my-4 border-l-4 border-white/20 pl-4 italic text-white/65">{children}</blockquote>;
  },
  hr: () => <hr className="my-6 border-white/10" />,
  // Plain <img>: lesson images come from any host and have unknown sizes.
  img: ({ src, alt }) =>
    typeof src === 'string' ? (
      <img src={src} alt={alt ?? ''} loading="lazy" className="my-4 h-auto max-w-full rounded-xl border border-white/10" />
    ) : null,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full border-collapse text-left text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-white/[0.06] text-white">{children}</thead>,
  th: ({ children, style }) => <th style={style} className="border-b border-white/10 px-3 py-2 font-bold">{children}</th>,
  td: ({ children, style }) => <td style={style} className="border-b border-white/5 px-3 py-2 text-white/75">{children}</td>,
  pre: ({ children }) => {
    const code = Array.isArray(children) ? children[0] : children;
    const className = (code as { props?: { className?: string } } | undefined)?.props?.className ?? '';
    if (className.includes('language-mermaid')) {
      return <MermaidDiagram code={textOf(children).replace(/\n$/, '')} />;
    }
    const lang = /language-([\w-]+)/.exec(className)?.[1];
    return (
      <div className="my-4 overflow-hidden rounded-xl border border-white/10 bg-black/50">
        {lang && <div className="border-b border-white/10 px-4 py-1.5 font-mono text-xs uppercase text-white/45">{lang}</div>}
        <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-white/85">
          <code>{textOf(children).replace(/\n$/, '')}</code>
        </pre>
      </div>
    );
  },
  // Inline code only: code blocks are rendered by `pre` above.
  code: ({ children }) => (
    <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em] text-sky">{children}</code>
  ),
};

export function LessonMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="text-sm break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkCallouts]} components={components} skipHtml>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

export default LessonMarkdown;

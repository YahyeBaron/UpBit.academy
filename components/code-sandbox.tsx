'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Copy, Check, Terminal, Layout, Code2, AlertCircle } from 'lucide-react';

interface CodePreset {
  id: string;
  name: string;
  language: 'javascript' | 'html';
  code: string;
}

const DEFAULT_PRESETS: CodePreset[] = [
  {
    id: 'js-async',
    name: 'Async/Await Data Fetching',
    language: 'javascript',
    code: `// Interactive JavaScript Sandbox
async function fetchUserDemo() {
  console.log("Initializing API request...");
  
  const user = {
    id: "user_9921",
    name: "BitScholar Student",
    role: "Developer",
    skills: ["Next.js 15", "React 19", "TypeScript", "Tailwind v4"]
  };
  
  await new Promise((resolve) => setTimeout(resolve, 800));
  
  console.log("User fetched successfully:");
  console.log(user);
  console.log("Active Skills:", user.skills.join(" • "));
  return user;
}

fetchUserDemo();`,
  },
  {
    id: 'html-card',
    name: 'Glassmorphism Card UI',
    language: 'html',
    code: `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      margin: 0;
      padding: 24px;
      font-family: system-ui, -apple-system, sans-serif;
      background: #050914;
      color: #fff;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 200px;
    }
    .card {
      background: #0A1124;
      border: 1px solid rgba(168, 216, 255, 0.25);
      padding: 24px;
      border-radius: 16px;
      width: 100%;
      max-width: 320px;
    }
    .badge {
      display: inline-block;
      background: #A8D8FF;
      color: #050914;
      font-size: 10px;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 9999px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    h3 { margin: 0 0 8px 0; font-size: 18px; color: #fff; }
    p { margin: 0; font-size: 13px; color: rgba(255,255,255,0.75); line-height: 1.5; }
    button {
      margin-top: 16px;
      width: 100%;
      padding: 10px;
      border: none;
      border-radius: 10px;
      background: #FF4D5A;
      color: white;
      font-weight: bold;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">BitScholar Academy Interactive</span>
    <h3>Next.js 15 LMS</h3>
    <p>Practice writing clean code and dynamic styling right inside your lesson environment.</p>
    <button onclick="alert('Hello from BitScholar Sandbox!')">Click me</button>
  </div>
</body>
</html>`,
  },
  {
    id: 'js-array',
    name: 'Array Methods & State Sync',
    language: 'javascript',
    code: `// Array Methods Demo
const lessons = [
  { id: 1, title: 'Course Intro', duration: '5m', completed: true },
  { id: 2, title: 'Server Components', duration: '14m', completed: true },
  { id: 3, title: 'Mux Player Setup', duration: '20m', completed: false },
  { id: 4, title: 'Stripe Webhooks', duration: '18m', completed: false }
];

console.log("Total Lessons:", lessons.length);

const completed = lessons.filter(l => l.completed);
console.log("Completed Lessons:", completed.map(l => l.title));

const progressPct = Math.round((completed.length / lessons.length) * 100);
console.log(\`Overall Progress: \${progressPct}%\`);`,
  },
];

interface CodeSandboxProps {
  initialCode?: string;
  initialLanguage?: 'javascript' | 'html';
}

/**
 * FU-16: JavaScript runs in a hidden sandboxed iframe (opaque origin: no access to the page, its
 * cookies or the student's session) instead of `new Function` in the page. The code goes in as a
 * normal inline <script> (no eval), so an enforced CSP keeps the playground working. Console
 * output and errors come back by postMessage, tagged with the run id.
 */
export const RUN_TIMEOUT_MS = 5000;

export function buildRunnerDocument(code: string, runId: string): string {
  const id = JSON.stringify(runId);
  const safeCode = code.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><body><script>
(function () {
  var id = ${id};
  function send(type, msg) { parent.postMessage({ __playground: id, type: type, msg: msg }, '*'); }
  function fmt(args) {
    return Array.prototype.map.call(args, function (x) {
      try { return typeof x === 'object' ? JSON.stringify(x, null, 2) : String(x); } catch (e) { return String(x); }
    }).join(' ');
  }
  console.log = function () { send('log', fmt(arguments)); };
  console.info = console.log;
  console.warn = function () { send('log', '[WARN] ' + fmt(arguments)); };
  console.error = function () { send('log', '[ERROR] ' + fmt(arguments)); };
  window.onerror = function (message) { send('error', String(message)); return true; };
})();
</script><script>
${safeCode}
</script><script>parent.postMessage({ __playground: ${id}, type: 'done' }, '*');</script></body></html>`;
}

export default function CodeSandbox({ initialCode, initialLanguage = 'javascript' }: CodeSandboxProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>(DEFAULT_PRESETS[0].id);
  const [code, setCode] = useState<string>(initialCode || DEFAULT_PRESETS[0].code);
  const [language, setLanguage] = useState<'javascript' | 'html'>(initialLanguage);

  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [executing, setExecuting] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'split' | 'console' | 'preview'>('split');

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const runnerRef = useRef<HTMLIFrameElement>(null);
  const runIdRef = useRef<string | null>(null);
  const runTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runLogsRef = useRef<string[]>([]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { __playground?: string; type?: string; msg?: string } | null;
      // Only messages from our own runner frame, for the current run.
      if (!data || event.source !== runnerRef.current?.contentWindow || data.__playground !== runIdRef.current) return;
      if (data.type === 'log') {
        runLogsRef.current = [...runLogsRef.current, String(data.msg ?? '')];
        setLogs(runLogsRef.current);
      } else if (data.type === 'error') {
        setError(String(data.msg || 'Runtime error'));
      } else if (data.type === 'done') {
        if (runTimerRef.current) clearTimeout(runTimerRef.current);
        if (runLogsRef.current.length === 0) setLogs(['// Code executed with no console output']);
        setExecuting(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (runTimerRef.current) clearTimeout(runTimerRef.current);
    };
  }, []);

  const handlePresetSelect = (presetId: string) => {
    const preset = DEFAULT_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setSelectedPreset(preset.id);
      setCode(preset.code);
      setLanguage(preset.language);
      setLogs([]);
      setError(null);
      if (preset.language === 'html') {
        setViewMode('preview');
      } else {
        setViewMode('split');
      }
    }
  };

  const runCode = () => {
    setExecuting(true);
    setLogs([]);
    setError(null);

    if (language === 'html') {
      if (iframeRef.current) {
        iframeRef.current.srcdoc = code;
      }
      setExecuting(false);
      return;
    }

    // FU-16: run in the hidden sandboxed frame; output arrives by postMessage (see above).
    const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    runIdRef.current = runId;
    runLogsRef.current = [];
    if (runTimerRef.current) clearTimeout(runTimerRef.current);
    runTimerRef.current = setTimeout(() => {
      if (runIdRef.current !== runId) return;
      runIdRef.current = null;
      if (runnerRef.current) runnerRef.current.srcdoc = '';
      setError(`Stopped: the code ran longer than ${RUN_TIMEOUT_MS / 1000} seconds.`);
      setExecuting(false);
    }, RUN_TIMEOUT_MS);
    if (runnerRef.current) runnerRef.current.srcdoc = buildRunnerDocument(code, runId);
  };

  useEffect(() => {
    if (language === 'html' && iframeRef.current) {
      iframeRef.current.srcdoc = code;
    }
  }, [code, language]);

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetCode = () => {
    const current = DEFAULT_PRESETS.find((p) => p.id === selectedPreset);
    if (current) {
      setCode(current.code);
      setLogs([]);
      setError(null);
    }
  };

  return (
    <div className="rounded-container border border-sky/20 bg-panel overflow-hidden flex flex-col font-sans">
      {/* Hidden sandbox that runs the JavaScript (FU-16). No allow-same-origin: opaque origin. */}
      <iframe ref={runnerRef} title="JavaScript runner" sandbox="allow-scripts" className="hidden" aria-hidden="true" tabIndex={-1} />
      <div className="px-4 py-3 bg-page border-b border-sky/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className="w-3 h-3 rounded-full bg-brand-coral inline-block" />
            <span className="w-3 h-3 rounded-full bg-white/40 inline-block" />
            <span className="w-3 h-3 rounded-full bg-sky inline-block" />
          </div>

          <select
            value={selectedPreset}
            onChange={(e) => handlePresetSelect(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-panel border border-sky/25 text-xs font-semibold text-white focus:border-sky cursor-pointer"
          >
            {DEFAULT_PRESETS.map((p) => (
              <option key={p.id} value={p.id} className="bg-page text-white">
                {p.name} ({p.language.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-panel border border-sky/20 rounded-lg p-0.5 text-xs text-white/70">
            <button
              onClick={() => setViewMode('split')}
              className={`px-2.5 py-1 rounded-md transition-colors ${viewMode === 'split' ? 'bg-sky text-page font-bold' : 'hover:text-white'}`}
            >
              Split
            </button>
            <button
              onClick={() => setViewMode('console')}
              className={`px-2.5 py-1 rounded-md transition-colors ${viewMode === 'console' ? 'bg-sky text-page font-bold' : 'hover:text-white'}`}
            >
              Console
            </button>
            {language === 'html' && (
              <button
                onClick={() => setViewMode('preview')}
                className={`px-2.5 py-1 rounded-md transition-colors ${viewMode === 'preview' ? 'bg-sky text-page font-bold' : 'hover:text-white'}`}
              >
                UI Preview
              </button>
            )}
          </div>

          <button
            onClick={resetCode}
            className="p-2 rounded-lg bg-panel hover:bg-panel-raised text-white/70 hover:text-white transition-colors"
            title="Reset code"
          >
            <RotateCcw size={14} />
          </button>

          <button
            onClick={copyCode}
            className="p-2 rounded-lg bg-panel hover:bg-panel-raised text-white/70 hover:text-white transition-colors"
            title="Copy snippet"
          >
            {copied ? <Check size={14} className="text-sky" /> : <Copy size={14} />}
          </button>

          <button
            onClick={runCode}
            disabled={executing}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-xs transition-all disabled:opacity-50"
          >
            <Play size={13} fill="currentColor" /> {executing ? 'Running…' : 'Run Code'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[380px] divide-y lg:divide-y-0 lg:divide-x divide-sky/15">
        <div className={`flex flex-col bg-page ${viewMode === 'console' || viewMode === 'preview' ? 'hidden lg:flex' : ''}`}>
          <div className="px-4 py-2 bg-panel border-b border-sky/10 flex items-center justify-between text-label tracking-normal font-mono text-white/65">
            <span className="flex items-center gap-1.5">
              <Code2 size={13} className="text-sky" /> {language === 'javascript' ? 'script.js' : 'index.html'}
            </span>
            <span className="text-white/50">{code.split('\n').length} lines</span>
          </div>

          <div className="relative flex-1 p-3 font-mono text-xs text-white">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              className="w-full h-full min-h-[320px] bg-transparent text-sky font-mono text-xs leading-relaxed resize-none selection:bg-sky/30"
            />
          </div>
        </div>

        <div className={`flex flex-col bg-panel ${viewMode === 'split' ? 'block' : ''}`}>
          <div className="px-4 py-2 bg-page border-b border-sky/10 flex items-center justify-between text-label tracking-normal font-mono text-white/65">
            <span className="flex items-center gap-1.5">
              {language === 'html' && viewMode === 'preview' ? (
                <>
                  <Layout size={13} className="text-sky" /> Rendered UI Preview
                </>
              ) : (
                <>
                  <Terminal size={13} className="text-sky" /> Output Console
                </>
              )}
            </span>
            <button
              onClick={() => { setLogs([]); setError(null); }}
              className="text-label tracking-normal text-white/55 hover:text-white"
            >
              Clear output
            </button>
          </div>

          <div className="flex-1 p-4 font-mono text-xs overflow-y-auto">
            {language === 'html' && (viewMode === 'preview' || viewMode === 'split') ? (
              <iframe
                ref={iframeRef}
                title="Live HTML preview"
                className="w-full h-full min-h-[300px] rounded-xl bg-white border border-sky/20"
                sandbox="allow-scripts"
              />
            ) : (
              <div className="space-y-2">
                {error && (
                  <div className="p-3 rounded-xl bg-brand-coral/15 border border-brand-coral/35 text-brand-coral flex items-start gap-2 text-xs">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">Runtime error</strong>
                      <span className="font-mono">{error}</span>
                    </div>
                  </div>
                )}

                {logs.length > 0 ? (
                  logs.map((log, i) => (
                    <pre
                      key={i}
                      className="p-2 rounded-lg bg-page border border-sky/15 text-sky font-mono text-xs leading-relaxed whitespace-pre-wrap break-all"
                    >
                      {log}
                    </pre>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-white/50 space-y-2">
                    <Terminal size={24} className="opacity-50" />
                    <p className="text-xs">Click &quot;Run Code&quot; above to execute and see console output.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, memo } from 'react';
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import atomOneDark from 'react-syntax-highlighter/dist/esm/styles/hljs/atom-one-dark';

// Register only languages used in the Nginx guide (~80% smaller bundle)
import bash from 'react-syntax-highlighter/dist/esm/languages/hljs/bash';
import nginx from 'react-syntax-highlighter/dist/esm/languages/hljs/nginx';
import javascript from 'react-syntax-highlighter/dist/esm/languages/hljs/javascript';
import yaml from 'react-syntax-highlighter/dist/esm/languages/hljs/yaml';
import json from 'react-syntax-highlighter/dist/esm/languages/hljs/json';
import python from 'react-syntax-highlighter/dist/esm/languages/hljs/python';
import dockerfile from 'react-syntax-highlighter/dist/esm/languages/hljs/dockerfile';
import xml from 'react-syntax-highlighter/dist/esm/languages/hljs/xml';
import css from 'react-syntax-highlighter/dist/esm/languages/hljs/css';
import plaintext from 'react-syntax-highlighter/dist/esm/languages/hljs/plaintext';

SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('shell', bash);
SyntaxHighlighter.registerLanguage('sh', bash);
SyntaxHighlighter.registerLanguage('nginx', nginx);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('yaml', yaml);
SyntaxHighlighter.registerLanguage('yml', yaml);
SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('dockerfile', dockerfile);
SyntaxHighlighter.registerLanguage('html', xml);
SyntaxHighlighter.registerLanguage('xml', xml);
SyntaxHighlighter.registerLanguage('css', css);
SyntaxHighlighter.registerLanguage('text', plaintext);

const LANG_COLORS = {
  nginx: '#4ade80',
  bash: '#facc15', shell: '#facc15', sh: '#facc15',
  javascript: '#60a5fa', js: '#60a5fa',
  json: '#f472b6',
  yaml: '#a78bfa', yml: '#a78bfa',
  python: '#34d399',
  dockerfile: '#38bdf8',
  html: '#fb923c',
  css: '#818cf8',
};

const CodeBlock = memo(function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);
  const lang = language || 'text';
  const color = LANG_COLORS[lang] || '#94a3b8';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const el = document.createElement('textarea');
      el.value = code;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lineCount = code.split('\n').length;

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <div className="terminal-dots">
          <span className="dot dot-red" />
          <span className="dot dot-yellow" />
          <span className="dot dot-green" />
        </div>
        <span className="code-lang" style={{ color }}>{lang}</span>
        <button
          className={`copy-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          title="Copy code"
        >
          {copied ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={lang}
        style={atomOneDark}
        showLineNumbers={lineCount > 6}
        wrapLongLines={false}
        customStyle={{
          margin: 0,
          padding: '1.1rem 1.25rem',
          fontSize: '0.84rem',
          lineHeight: '1.65',
          background: '#0d1117',
          borderRadius: 0,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
        }}
        lineNumberStyle={{
          color: '#3d4757',
          fontSize: '0.75rem',
          paddingRight: '1.25rem',
          minWidth: '2.5rem',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
});

export default CodeBlock;

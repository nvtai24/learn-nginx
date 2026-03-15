import { useMemo, memo, useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock.jsx';

// Renders markdown for one section — memo ensures it never re-renders after mount
const SectionMarkdown = memo(function SectionMarkdown({ content, components }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  );
});

// Renders a placeholder until the section is near the viewport, then mounts content
const LazySection = memo(function LazySection({ id, children, eager }) {
  const [visible, setVisible] = useState(eager);
  const ref = useRef(null);

  useEffect(() => {
    if (visible) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <section id={id} ref={ref} className="content-section">
      {visible
        ? <div className="section-content section-fade-in">{children}</div>
        : <div className="section-placeholder" />
      }
    </section>
  );
});

export default function ContentView({ sections }) {
  // Stable reference — created once, never causes re-renders of ReactMarkdown
  const components = useMemo(() => ({
    code({ node, inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const code = String(children).replace(/\n$/, '');
      if (!inline) return <CodeBlock code={code} language={match?.[1] || ''} />;
      return <code className="inline-code" {...props}>{children}</code>;
    },
    h1: ({ children }) => <h1 className="md-h1">{children}</h1>,
    h2: ({ children }) => <h2 className="md-h2">{children}</h2>,
    h3: ({ children }) => <h3 className="md-h3">{children}</h3>,
    h4: ({ children }) => <h4 className="md-h4">{children}</h4>,
    p:  ({ children }) => <p className="md-p">{children}</p>,
    ul: ({ children }) => <ul className="md-ul">{children}</ul>,
    ol: ({ children }) => <ol className="md-ol">{children}</ol>,
    li: ({ children }) => <li className="md-li">{children}</li>,
    table: ({ children }) => (
      <div className="table-wrapper">
        <table className="md-table">{children}</table>
      </div>
    ),
    th: ({ children }) => <th className="md-th">{children}</th>,
    td: ({ children }) => <td className="md-td">{children}</td>,
    blockquote: ({ children }) => <blockquote className="md-blockquote">{children}</blockquote>,
    strong: ({ children }) => <strong className="md-strong">{children}</strong>,
    hr: () => <hr className="md-hr" />,
    a: ({ href, children }) => {
      const isExternal = href?.startsWith('http');
      return (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noreferrer' : undefined}
          className="md-link"
        >
          {children}
          {isExternal && (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ marginLeft: 3, verticalAlign: 'middle', display: 'inline' }}>
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          )}
        </a>
      );
    },
  }), []);

  return (
    <main className="content-main">
      <div className="content-hero">
        <div className="hero-eyebrow">
          <div className="hero-badge">Complete Reference</div>
        </div>
        <h1 className="hero-title">
          <span className="hero-accent">Nginx</span> Knowledge Guide
        </h1>
        <p className="hero-desc">
          A comprehensive guide covering theory, hands-on labs, and assignments — from beginner to advanced.
        </p>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-num">19</span>
            <span className="stat-label">Sections</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-num">6</span>
            <span className="stat-label">Labs</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-num">6</span>
            <span className="stat-label">Assignments</span>
          </div>
        </div>
      </div>

      {sections.map((section, idx) => (
        <LazySection key={section.id} id={section.id} eager={idx < 3}>
          <SectionMarkdown content={section.content} components={components} />
        </LazySection>
      ))}

      <footer className="content-footer">
        <p>Nginx Complete Knowledge Guide · Built with React</p>
        <div className="footer-links">
          <a href="https://nginx.org/en/docs/" target="_blank" rel="noreferrer">Official Docs</a>
          <span>·</span>
          <a href="https://www.nginx.com/resources/wiki/" target="_blank" rel="noreferrer">Nginx Wiki</a>
          <span>·</span>
          <a href="https://ssl-config.mozilla.org/" target="_blank" rel="noreferrer">Mozilla SSL Config</a>
        </div>
      </footer>
    </main>
  );
}

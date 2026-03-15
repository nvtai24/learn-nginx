import { useState, useEffect, useCallback } from 'react';
import readme from '../README.md?raw';
import { parseSections } from './utils/parseMarkdown.js';
import Sidebar from './components/Sidebar.jsx';
import ContentView from './components/ContentView.jsx';
import './App.css';

const sections = parseSections(readme);

export const NginxLogo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    <rect width="28" height="28" rx="6" fill="#052e05"/>
    <rect width="28" height="28" rx="6" stroke="#4ade80" strokeOpacity="0.6" strokeWidth="1"/>
    <path d="M7.5 20.5V7.5L20.5 20.5V7.5" stroke="#4ade80" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export default function App() {
  const [activeId, setActiveId] = useState(sections[0]?.id || '');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .map(e => ({ id: e.target.id, top: e.target.getBoundingClientRect().top }))
          .filter(e => e.top < window.innerHeight * 0.5);
        if (visible.length > 0) {
          visible.sort((a, b) => Math.abs(a.top) - Math.abs(b.top));
          setActiveId(visible[0].id);
        }
      },
      { threshold: 0.1, rootMargin: '-64px 0px -40% 0px' }
    );
    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
      setActiveId(id);
    }
  }, []);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (!query.trim()) { setSearchResults([]); return; }
    const q = query.toLowerCase();
    const results = sections
      .filter(s => s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q))
      .slice(0, 8)
      .map(s => ({
        id: s.id, title: s.title, icon: s.icon, number: s.number,
        preview: (() => {
          const idx = s.content.toLowerCase().indexOf(q);
          if (idx === -1) return '';
          const start = Math.max(0, idx - 30);
          const end = Math.min(s.content.length, idx + 80);
          return '…' + s.content.slice(start, end).replace(/[#`*_]/g, '') + '…';
        })(),
      }));
    setSearchResults(results);
  }, []);

  const handleKeyDown = useCallback((e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setShowSearch(s => !s); }
    if (e.key === 'Escape') { setShowSearch(false); setSearchQuery(''); setSearchResults([]); }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const activeSection = sections.find(s => s.id === activeId);

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <button className={`hamburger ${sidebarOpen ? 'hamburger-open' : ''}`}
            onClick={() => setSidebarOpen(o => !o)} aria-label="Toggle menu">
            <span /><span /><span />
          </button>
          <div className="header-brand">
            <NginxLogo size={26} />
            <div className="brand-titles">
              <span className="brand-text">Nginx Guide</span>
              <span className="brand-sub">Complete Reference</span>
            </div>
          </div>
        </div>

        <div className="header-center">
          <button className="search-trigger" onClick={() => setShowSearch(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span className="search-placeholder">Search anything...</span>
            <kbd>⌃K</kbd>
          </button>
        </div>

        <div className="header-right">
          {activeSection && (
            <div className="active-crumb">
              <span className="crumb-icon">{activeSection.icon}</span>
              <span className="crumb-title">{activeSection.title}</span>
            </div>
          )}
        </div>
      </header>

      {showSearch && (
        <div className="search-modal-overlay"
          onClick={() => { setShowSearch(false); setSearchQuery(''); setSearchResults([]); }}>
          <div className="search-modal" onClick={e => e.stopPropagation()}>
            <div className="search-input-wrapper">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input autoFocus type="text" placeholder="Search sections, configs, commands..."
                value={searchQuery} onChange={e => handleSearch(e.target.value)} className="search-input" />
              {searchQuery
                ? <button className="search-clear" onClick={() => { setSearchQuery(''); setSearchResults([]); }}>✕</button>
                : <kbd className="search-esc">Esc</kbd>
              }
            </div>

            {searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map((r, i) => (
                  <button key={r.id} className="search-result-item"
                    onClick={() => { scrollToSection(r.id); setShowSearch(false); setSearchQuery(''); setSearchResults([]); }}>
                    <span className="result-icon">{r.icon}</span>
                    <div className="result-body">
                      <div className="result-title">
                        <span className="result-num">{r.number}.</span> {r.title}
                      </div>
                      {r.preview && <div className="result-preview">{r.preview}</div>}
                    </div>
                    <span className="result-arrow">↵</span>
                  </button>
                ))}
              </div>
            )}

            {searchQuery && searchResults.length === 0 && (
              <div className="search-empty">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.3 }}>
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <p>No results for <strong>"{searchQuery}"</strong></p>
              </div>
            )}

            {!searchQuery && (
              <div className="search-hints">
                <div className="hints-title">Jump to section</div>
                <div className="hints-grid">
                  {sections.map(s => (
                    <button key={s.id} className="hint-item"
                      onClick={() => { scrollToSection(s.id); setShowSearch(false); }}>
                      <span className="hint-icon">{s.icon}</span>
                      <span className="hint-label">{s.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showScrollTop && (
        <button className="scroll-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top" title="Back to top">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      )}

      <div className="app-body">
        <Sidebar sections={sections} activeId={activeId}
          onSectionClick={scrollToSection} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="content-wrapper">
          <ContentView sections={sections} />
        </div>
      </div>
    </div>
  );
}

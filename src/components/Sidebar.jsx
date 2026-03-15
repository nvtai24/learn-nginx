import { useEffect, useRef } from 'react';
import { NginxLogo } from '../App.jsx';

const CATEGORY_COLORS = {
  0: '#38bdf8', 1: '#a78bfa', 2: '#f472b6', 3: '#fb923c', 4: '#facc15',
  5: '#4ade80', 6: '#2dd4bf', 7: '#60a5fa', 8: '#f87171', 9: '#e879f9',
  10: '#34d399', 11: '#fbbf24', 12: '#f87171', 13: '#a3e635', 14: '#22d3ee',
  15: '#818cf8', 16: '#fb7185', 17: '#c084fc', 18: '#38bdf8',
};

export default function Sidebar({ sections, activeId, onSectionClick, isOpen, onClose }) {
  const activeRef = useRef(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeId]);

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>

        <div className="sidebar-header">
          <div className="sidebar-logo">
            <NginxLogo size={30} />
            <div className="sidebar-brand">
              <span className="sidebar-brand-name">nginx</span>
              <span className="sidebar-brand-tag">Knowledge Guide</span>
            </div>
          </div>
          <div className="sidebar-meta">{sections.length} sections</div>
        </div>

        <div className="sidebar-search-hint" onClick={() => document.querySelector('.search-trigger')?.click()}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <span>Quick search...</span>
          <kbd>⌃K</kbd>
        </div>

        <nav className="sidebar-nav">
          {sections.map((section, idx) => {
            const isActive = activeId === section.id;
            const color = CATEGORY_COLORS[idx] || '#38bdf8';
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                ref={isActive ? activeRef : null}
                className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                style={isActive ? { '--item-color': color } : {}}
                onClick={(e) => { e.preventDefault(); onSectionClick(section.id); onClose(); }}
              >
                <span className="nav-indicator" style={isActive ? { background: color } : {}} />
                <span className="nav-icon">{section.icon}</span>
                <span className="nav-text">{section.title}</span>
                <span className="nav-num">{section.number}</span>
              </a>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <a href="https://nginx.org/en/docs/" target="_blank" rel="noreferrer" className="footer-link">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            nginx.org official docs
          </a>
        </div>
      </aside>
    </>
  );
}

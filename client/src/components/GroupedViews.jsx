import { useState, useMemo } from 'react';

export function GroupedViews({ title, rows, filterKey, setFilters, setActiveTab }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedName, setSelectedName] = useState('all');

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const filteredRows = useMemo(() => sortedRows.filter((row) => {
    if (search && !row.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (selectedName !== 'all' && row.name !== selectedName) return false;
    if (filterType === 'in-progress' && (row.completionPercent === 100 || row.solved === 0)) return false;
    if (filterType === 'completed' && row.completionPercent < 100) return false;
    if (filterType === 'not-started' && row.solved > 0) return false;
    return true;
  }), [sortedRows, search, filterType, selectedName]);

  return (
    <section className="panel grouped-view">
      <div className="panel-title" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2>{title}</h2>
          <p>Click any row to filter the question table.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-field" style={{ minWidth: '220px', position: 'relative' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}>
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input 
              type="text" 
              placeholder={`Search ${filterKey === 'company' ? 'companies' : filterKey + 's'}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '44px', width: '100%' }}
            />
          </div>
          <select value={selectedName} onChange={(e) => setSelectedName(e.target.value)} style={{ minWidth: '160px' }}>
            <option value="all">All {filterKey === 'company' ? 'Companies' : 'Topics'}</option>
            {sortedRows.map((r) => (
              <option key={r.name} value={r.name}>{r.name}</option>
            ))}
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ minWidth: '160px' }}>
            <option value="all">All Status</option>
            <option value="not-started">Not Started</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>
      <div className="group-list">
        {filteredRows.length > 0 ? filteredRows.map((row) => (
          <button
            className="group-row"
            key={row.name}
            onClick={() => {
              setFilters((prev) => ({ ...prev, [filterKey]: row.name, page: 1 }));
              setActiveTab('questions');
            }}
          >
            <span className="group-row-name" style={{ textAlign: 'left' }}>{row.name}</span>
            <strong className="group-row-count" style={{ flexShrink: 0, minWidth: '70px', textAlign: 'center' }}>{row.solved}/{row.total}</strong>
          </button>
        )) : (
          <div style={{ color: 'var(--muted)', padding: '20px 0', textAlign: 'center' }}>No {filterKey}s found.</div>
        )}
      </div>
    </section>
  );
}

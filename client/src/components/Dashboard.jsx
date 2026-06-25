import { CheckCircle2, Clock3, Star, Target, TrendingUp, AlertTriangle } from 'lucide-react';
import { ProgressBar } from './ProgressBar';
import { ConsistencyGraph } from './ConsistencyGraph';

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <article className="stat-card" style={accent ? { '--accent': accent } : {}}>
      <div className="stat-icon" style={accent ? { background: `${accent}18`, borderColor: `${accent}28`, color: accent } : {}}>
        <Icon size={22} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {sub && <small>{sub}</small>}
      </div>
    </article>
  );
}

function MiniBars({ title, rows }) {
  return (
    <section className="panel">
      <div className="panel-title"><h2>{title}</h2></div>
      <div className="bar-list">
        {rows.slice(0, 12).map((row) => (
          <div className="bar-row" key={row.name || row[0]}>
            <div className="bar-label">
              <span>{row.name || row[0]}</span>
              <b>{row.solved || 0}/{row.total || row[1]}</b>
            </div>
            <ProgressBar value={row.completionPercent || 0} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Dashboard({ stats, meta, activityData = [], setActiveTab, setFilters }) {
  const status = stats?.statusCounts || {};
  const difficultyRows = Object.entries(stats?.difficulty || {}).map(([name, value]) => ({
    name, ...value, completionPercent: value.total ? Math.round((value.solved / value.total) * 1000) / 10 : 0
  }));

  const dueForReview = stats?.dueForReview || 0;

  return (
    <div className="dashboard-grid">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Dataset audit</p>
          <h2>{meta?.uniqueQuestions?.toLocaleString()} unique questions</h2>
          <p>
            Built from {meta?.companyFoldersChecked} companies and {meta?.csvSheetsScanned} source CSV sheets.
            {meta?.duplicateSourceRowsRemoved?.toLocaleString()} duplicate source rows were removed.
          </p>
        </div>
        <ProgressBar value={stats?.completionPercent || 0} label="Overall completion" />
      </section>

      <div className="stats-grid">
        <StatCard icon={Target} label="Total" value={stats?.total?.toLocaleString() || 0} sub="questions in current view" />
        <StatCard icon={CheckCircle2} label="Solved" value={stats?.solved?.toLocaleString() || 0} sub={`${stats?.completionPercent || 0}% complete`} accent="#10b981" />
        <StatCard icon={Clock3} label="In progress" value={status.in_progress || 0} sub="active problems" accent="#3b82f6" />
        <StatCard icon={TrendingUp} label="Revision" value={status.revision || 0} sub="needs revisit" accent="#f59e0b" />
        <StatCard icon={Star} label="Favorites" value={stats?.favorites || 0} sub="bookmarked" accent="#f59e0b" />
      </div>

      {/* Due for Review Alert */}
      {dueForReview > 0 && (
        <section
          className="panel review-alert"
          onClick={() => { setFilters(f => ({ ...f, status: 'revision', page: 1 })); setActiveTab('questions'); }}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '14px', padding: '12px', color: '#f59e0b', flexShrink: 0 }}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#fbbf24' }}>
                {dueForReview} question{dueForReview !== 1 ? 's' : ''} due for review today!
              </h3>
              <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '14px' }}>
                Based on your confidence ratings and spaced repetition schedule. Click to review them now.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Daily Consistency Graph */}
      <ConsistencyGraph activityData={activityData} />

      <section className="panel status-panel">
        <div className="panel-title"><h2>Status breakdown</h2></div>
        <div className="status-grid">
          {Object.entries({ not_started: 'Not Started', in_progress: 'In Progress', solved: 'Solved', revision: 'Revision', skipped: 'Skipped' }).map(([key, label]) => (
            <div className={`status-chip ${key}`} key={key}>
              <span>{label}</span>
              <strong>{status[key] || 0}</strong>
            </div>
          ))}
        </div>
      </section>

      <MiniBars title="By difficulty" rows={difficultyRows} />
      <MiniBars title="Top companies" rows={stats?.companies || []} />
      <MiniBars title="Top topics" rows={stats?.topics || []} />
    </div>
  );
}

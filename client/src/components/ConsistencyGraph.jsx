import { useMemo } from 'react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function getColor(count) {
  if (!count) return 'var(--cell-empty)';
  if (count <= 1) return 'var(--cell-1)';
  if (count <= 3) return 'var(--cell-2)';
  if (count <= 6) return 'var(--cell-3)';
  return 'var(--cell-4)';
}

function buildWeeks(activityData) {
  // Map date -> count
  const map = {};
  for (const { date, count } of activityData) {
    map[date] = count;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Go back to the Sunday 52 full weeks ago
  const startDay = new Date(today);
  startDay.setDate(today.getDate() - today.getDay() - 51 * 7);

  const weeks = [];
  const cursor = new Date(startDay);

  while (cursor <= today) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const iso = cursor.toLocaleDateString('en-CA'); // local YYYY-MM-DD
      week.push({
        date: iso,
        count: map[iso] || 0,
        isToday: cursor.toLocaleDateString('en-CA') === today.toLocaleDateString('en-CA'),
        isFuture: cursor > today,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }

  return weeks;
}

function computeStreaks(activityData) {
  if (!activityData.length) return { current: 0, longest: 0, totalDays: 0 };

  const dateSet = new Set(activityData.map(a => a.date));
  const todayStr = new Date().toLocaleDateString('en-CA');

  // Current streak: walk backwards from today
  let current = 0;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  // If today has no activity yet, still allow yesterday's streak
  if (!dateSet.has(todayStr)) d.setDate(d.getDate() - 1);
  while (dateSet.has(d.toLocaleDateString('en-CA'))) {
    current++;
    d.setDate(d.getDate() - 1);
  }

  // Longest streak
  const sorted = [...dateSet].sort();
  let longest = 0, streak = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (i === 0) { streak = 1; continue; }
    const diff = (new Date(sorted[i]) - new Date(sorted[i - 1])) / 86400000;
    streak = diff === 1 ? streak + 1 : 1;
    longest = Math.max(longest, streak);
  }
  longest = Math.max(longest, streak);

  return { current, longest, totalDays: dateSet.size };
}

function getMonthLabels(weeks) {
  const labels = [];
  let lastMonth = -1;
  weeks.forEach((week, i) => {
    // Use the first day of the week (Sunday) to determine month
    const month = new Date(week[0].date + 'T00:00:00').getMonth();
    if (month !== lastMonth) {
      labels.push({ colIndex: i + 1, label: MONTHS[month] });
      lastMonth = month;
    }
  });
  return labels;
}

export function ConsistencyGraph({ activityData = [] }) {
  const weeks = useMemo(() => buildWeeks(activityData), [activityData]);
  const { current, longest, totalDays } = useMemo(() => computeStreaks(activityData), [activityData]);
  const monthLabels = useMemo(() => getMonthLabels(weeks), [weeks]);
  const totalActions = activityData.reduce((s, a) => s + (a.count || 0), 0);

  const CELL = 14;   // px per cell
  const GAP = 3;     // px gap
  const STEP = CELL + GAP;

  const gridWidth = weeks.length * STEP - GAP;
  const gridHeight = 7 * STEP - GAP;

  return (
    <section className="panel consistency-panel">
      <div className="panel-title" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2>Daily Consistency</h2>
          <p>Your grind graph — every square is a day you made progress.</p>
        </div>
        <div className="streak-badges">
          <div className="streak-badge current">
            <span>🔥 Current Streak</span>
            <strong>{current} day{current !== 1 ? 's' : ''}</strong>
          </div>
          <div className="streak-badge longest">
            <span>⚡ Longest Streak</span>
            <strong>{longest} day{longest !== 1 ? 's' : ''}</strong>
          </div>
          <div className="streak-badge total">
            <span>📅 Active Days</span>
            <strong>{totalDays}</strong>
          </div>
          <div className="streak-badge actions">
            <span>✅ Total Actions</span>
            <strong>{totalActions}</strong>
          </div>
        </div>
      </div>

      <div className="graph-outer">
        {/* Day-of-week labels */}
        <div className="graph-day-col" style={{ height: gridHeight + 22 }}>
          {/* spacer for month label row */}
          <div style={{ height: 22 }} />
          {DAY_LABELS.map((label, i) => (
            <div key={i} style={{ height: STEP, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 6, fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>
              {label}
            </div>
          ))}
        </div>

        <div style={{ overflowX: 'auto', flex: 1 }}>
          {/* Month labels */}
          <div style={{ position: 'relative', height: 22, width: gridWidth }}>
            {monthLabels.map(({ colIndex, label }) => (
              <span
                key={label + colIndex}
                style={{
                  position: 'absolute',
                  left: (colIndex - 1) * STEP,
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--muted)',
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* SVG-style grid using absolute-positioned divs inside a relative container */}
          <div style={{ position: 'relative', width: gridWidth, height: gridHeight }}>
            {weeks.map((week, wi) =>
              week.map((day, di) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} action${day.count !== 1 ? 's' : ''}`}
                  style={{
                    position: 'absolute',
                    left: wi * STEP,
                    top: di * STEP,
                    width: CELL,
                    height: CELL,
                    borderRadius: 3,
                    background: day.isFuture ? 'transparent' : getColor(day.count),
                    outline: day.isToday ? '2px solid rgba(139,92,246,0.8)' : 'none',
                    outlineOffset: 1,
                    transition: 'transform 0.12s ease',
                    cursor: 'default',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.5)'; e.currentTarget.style.zIndex = 10; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.zIndex = 0; }}
                />
              ))
            )}
          </div>

          {/* Legend */}
          <div className="graph-legend" style={{ marginTop: 12 }}>
            <span>Less</span>
            {['var(--cell-empty)', 'var(--cell-1)', 'var(--cell-2)', 'var(--cell-3)', 'var(--cell-4)'].map((bg, i) => (
              <div key={i} style={{ width: 12, height: 12, borderRadius: 2, background: bg }} />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProgressBar({ value = 0, label, hideText = false }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="progress-wrap" aria-label={label || `Progress ${safeValue}%`} style={hideText ? { minWidth: 0, gap: 0 } : {}}>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${safeValue}%` }} />
      </div>
      {!hideText && <span>{safeValue}%</span>}
    </div>
  );
}

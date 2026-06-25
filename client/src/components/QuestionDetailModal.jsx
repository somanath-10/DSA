import { useState, useEffect } from 'react';
import { ExternalLink, X, Clock, Cpu, BookOpen, Star, AlertCircle } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', color: '#64748b' },
  { value: 'in_progress', label: 'In Progress', color: '#3b82f6' },
  { value: 'solved',      label: 'Solved',      color: '#10b981' },
  { value: 'revision',    label: 'Revision',    color: '#f59e0b' },
  { value: 'skipped',     label: 'Skipped',     color: '#ef4444' },
];

const CONFIDENCE_OPTIONS = [
  { value: '',          label: '—',         emoji: '⬜', desc: 'Not rated' },
  { value: 'easy',     label: 'Easy',      emoji: '🟢', desc: 'Nailed it cold' },
  { value: 'medium',   label: 'Optimal',   emoji: '🟡', desc: 'Got it with effort' },
  { value: 'struggled',label: 'Struggled', emoji: '🔴', desc: 'Needed hints / review needed' },
];

export function QuestionDetailModal({ question, onClose, onSave }) {
  const p = question?.progress || {};

  const [status, setStatus]             = useState(p.status || 'not_started');
  const [favorite, setFavorite]         = useState(p.favorite || false);
  const [confidence, setConfidence]     = useState(p.confidence || '');
  const [timeComplexity, setTimeC]      = useState(p.timeComplexity || '');
  const [spaceComplexity, setSpaceC]    = useState(p.spaceComplexity || '');
  const [notes, setNotes]               = useState(p.notes || '');
  const [saving, setSaving]             = useState(false);

  // Sync when question changes
  useEffect(() => {
    if (!question) return;
    const p = question.progress || {};
    setStatus(p.status || 'not_started');
    setFavorite(p.favorite || false);
    setConfidence(p.confidence || '');
    setTimeC(p.timeComplexity || '');
    setSpaceC(p.spaceComplexity || '');
    setNotes(p.notes || '');
  }, [question?.id]);

  if (!question) return null;

  async function handleSave() {
    setSaving(true);
    await onSave(question.id, { status, favorite, confidence, timeComplexity, spaceComplexity, notes });
    setSaving(false);
    onClose();
  }

  // Auto-schedule next review when confidence is "struggled"
  function handleConfidence(val) {
    setConfidence(val);
    if (val === 'struggled') {
      // schedule review in 3 days (just a hint — actual saving done on Save)
    }
  }

  const nextReviewHint = confidence === 'struggled'
    ? 'Scheduled for review in 3 days'
    : confidence === 'medium'
    ? 'Scheduled for review in 7 days'
    : '';

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content detail-modal panel">
        {/* Header */}
        <div className="detail-modal-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span className={`difficulty ${question.difficulty?.toLowerCase()}`}>{question.difficulty}</span>
              <span style={{ color: 'var(--muted)', fontSize: '13px' }}>#{question.id} · {question.platform}</span>
            </div>
            <h2 style={{ margin: '8px 0 0', fontSize: '20px', fontWeight: 800, lineHeight: 1.3 }}>
              {question.title}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
            <a href={question.link} target="_blank" rel="noreferrer" className="icon-button" style={{ padding: '8px 12px', fontSize: '13px' }}>
              <ExternalLink size={14} /> Open
            </a>
            <button className="icon-button" onClick={onClose} style={{ padding: '8px 12px' }}>
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="detail-modal-body">
          {/* Status */}
          <div className="detail-section">
            <label className="detail-label">Status</label>
            <div className="status-pills">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`status-pill ${status === opt.value ? 'active' : ''}`}
                  style={{ '--pill-color': opt.color }}
                  onClick={() => setStatus(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Star / Favorite */}
          <div className="detail-section">
            <label className="detail-label">Importance</label>
            <button
              className={`favorite-toggle ${favorite ? 'active' : ''}`}
              onClick={() => setFavorite(f => !f)}
            >
              <Star size={16} fill={favorite ? 'currentColor' : 'none'} />
              {favorite ? 'Starred — Important question' : 'Star this question as important'}
            </button>
          </div>

          {/* Confidence Rating */}
          <div className="detail-section">
            <label className="detail-label">
              <BookOpen size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Confidence Rating
            </label>
            <div className="confidence-pills">
              {CONFIDENCE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`confidence-pill ${confidence === opt.value ? 'active' : ''}`}
                  onClick={() => handleConfidence(opt.value)}
                  title={opt.desc}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            {nextReviewHint && (
              <p className="review-hint">
                <AlertCircle size={13} style={{ display: 'inline', marginRight: '5px' }} />
                {nextReviewHint}
              </p>
            )}
          </div>

          {/* Complexity */}
          <div className="detail-section">
            <label className="detail-label">
              <Clock size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Complexity Analysis
            </label>
            <div className="complexity-row">
              <div className="complexity-field">
                <span className="complexity-label">Time</span>
                <input
                  type="text"
                  placeholder="e.g. O(N log N)"
                  value={timeComplexity}
                  onChange={e => setTimeC(e.target.value)}
                  maxLength={50}
                />
              </div>
              <div className="complexity-field">
                <span className="complexity-label">Space</span>
                <input
                  type="text"
                  placeholder="e.g. O(N)"
                  value={spaceComplexity}
                  onChange={e => setSpaceC(e.target.value)}
                  maxLength={50}
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="detail-section">
            <label className="detail-label">
              <Cpu size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Notes & Approach
            </label>
            <textarea
              rows={4}
              placeholder="Key insight, approach, pattern... e.g. 'Use two-pointer technique, sort first'"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              maxLength={5000}
              style={{ width: '100%', resize: 'vertical', borderRadius: '14px', padding: '14px 16px' }}
            />
            <small style={{ color: 'var(--muted)', fontSize: '12px' }}>{notes.length}/5000</small>
          </div>
        </div>

        <div className="detail-modal-footer">
          <button className="icon-button" onClick={onClose}>Cancel</button>
          <button className="icon-button save-btn" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : '✓ Save Progress'}
          </button>
        </div>
      </div>
    </div>
  );
}

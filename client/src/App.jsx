import { useEffect, useState } from 'react';
import { api, session } from './utils/api';
import { getLocalISODate } from './utils/constants';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { Filters } from './components/Filters';
import { QuestionTable } from './components/QuestionTable';
import { GroupedViews } from './components/GroupedViews';
import { Auth } from './components/Auth';
import { QuestionDetailModal } from './components/QuestionDetailModal';
import './styles.css';

const defaultFilters = {
  search: '',
  difficulty: '',
  company: '',
  topic: '',
  status: '',
  priority: '',
  sort: 'title',
  direction: 'asc',
  page: 1,
  limit: 50
};

export default function App() {
  const [signedIn, setSignedIn] = useState(session.isActive);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [questionPayload, setQuestionPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);

  // New state for detail modal
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [activityData, setActivityData] = useState([]);

  const queryFilters = filters;

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [metaResult, questionResult, activityResult] = await Promise.all([
        api.meta(),
        api.questions(queryFilters),
        api.activity()
      ]);
      setMeta(metaResult);
      setQuestionPayload(questionResult);
      setActivityData(activityResult || []);
    } catch (err) {
      setError(err.message || 'Could not load data');
    } finally {
      setLoading(false);
    }
  }

  async function refreshQuestions(nextFilters = queryFilters) {
    const questionResult = await api.questions(nextFilters);
    setQuestionPayload(questionResult);
  }

  async function refreshActivity() {
    try {
      const result = await api.activity();
      setActivityData(result || []);
    } catch (_) {}
  }

  useEffect(() => {
    const onExpired = () => setSignedIn(false);
    window.addEventListener('session-expired', onExpired);
    return () => window.removeEventListener('session-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    const timer = setTimeout(() => {
      loadAll();
    }, 300);
    return () => clearTimeout(timer);
  }, [JSON.stringify(queryFilters), signedIn]);

  async function updateProgress(id, patch) {
    try {
      // Merge spaced-repetition date into the same patch (single API call, single activity increment)
      const fullPatch = { ...patch };
      if (patch.confidence === 'struggled') {
        const d = new Date(); d.setDate(d.getDate() + 3);
        fullPatch.nextReviewAt = getLocalISODate(d);
        fullPatch.lastReviewedAt = getLocalISODate(new Date());
      } else if (patch.confidence === 'medium') {
        const d = new Date(); d.setDate(d.getDate() + 7);
        fullPatch.nextReviewAt = getLocalISODate(d);
        fullPatch.lastReviewedAt = getLocalISODate(new Date());
      } else if (patch.confidence === 'easy') {
        const d = new Date(); d.setDate(d.getDate() + 14);
        fullPatch.nextReviewAt = getLocalISODate(d);
        fullPatch.lastReviewedAt = getLocalISODate(new Date());
      }
      await api.updateProgress(id, fullPatch);
      await refreshQuestions();
      await refreshActivity();
    } catch (err) {
      setToast(err.message || 'Unable to update progress');
    }
  }

  async function performReset() {
    setShowResetModal(false);
    await api.resetProgress();
    await refreshQuestions();
    await refreshActivity();
    setToast('Progress reset');
  }

  async function importProgress(backup) {
    await api.importProgress(backup);
    await refreshQuestions();
    setToast('Progress backup imported');
  }

  async function exportFile(download) {
    try {
      await download();
    } catch (err) {
      setToast(err.message || 'Export failed');
    }
  }

  async function openQuestion(question) {
    setSelectedQuestion(question);
  }

  const stats = questionPayload?.stats;
  const questions = questionPayload?.items || [];
  const pagination = questionPayload?.pagination;
  const viewFilters = filters;

  if (!signedIn) {
    return <Auth onLogin={(user) => {
      session.start(user.token);
      setSignedIn(true);
    }} />;
  }

  return (
    <div className="app-shell">
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        filters={viewFilters} 
        onReset={() => setShowResetModal(true)} 
        onImport={importProgress} 
        onExport={exportFile}
        onLogout={() => {
          session.end();
          setQuestionPayload(null);
          setActivityData([]);
          setSignedIn(false);
        }}
      />

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="modal-overlay">
          <div className="modal-content panel">
            <h3 style={{ margin: '0 0 12px 0', fontSize: '20px' }}>Reset all progress?</h3>
            <p style={{ color: 'var(--muted)', margin: '0 0 24px 0', lineHeight: '1.5' }}>
              This will permanently delete all your progress, notes, favorites, and review dates. This action cannot be undone.
            </p>
            <div className="modal-actions" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="icon-button" onClick={() => setShowResetModal(false)}>Cancel</button>
              <button className="icon-button danger" onClick={performReset}>Yes, Reset</button>
            </div>
          </div>
        </div>
      )}

      {/* Question Detail Modal */}
      {selectedQuestion && (
        <QuestionDetailModal
          question={selectedQuestion}
          onClose={() => setSelectedQuestion(null)}
          onSave={updateProgress}
        />
      )}

      {toast && <button className="toast" onClick={() => setToast('')}>{toast}</button>}
      {error && <div className="error-box">{error}</div>}
      {loading && !questionPayload ? <div className="loading">Loading tracker...</div> : (
        <main>
          {activeTab === 'dashboard' && (
            <Dashboard
              stats={stats}
              meta={meta}
              activityData={activityData}
              setActiveTab={setActiveTab}
              setFilters={setFilters}
            />
          )}
          
          {activeTab === 'questions' && (
            <>
              <Filters meta={meta} filters={filters} setFilters={setFilters} onClear={() => setFilters(defaultFilters)} />
              <QuestionTable
                questions={questions}
                onUpdateProgress={updateProgress}
                onOpenQuestion={openQuestion}
                pagination={pagination}
                setFilters={setFilters}
              />
            </>
          )}
          
          {activeTab === 'companies' && (
            <GroupedViews title="Company progress" rows={stats?.companies || []} filterKey="company" setFilters={setFilters} setActiveTab={setActiveTab} />
          )}
          
          {activeTab === 'topics' && (
            <GroupedViews title="Topic progress" rows={stats?.topics || []} filterKey="topic" setFilters={setFilters} setActiveTab={setActiveTab} />
          )}
        </main>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle, ChevronLeft, ChevronRight, Clock, Send } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Modal } from '../../components/Modal';

export const OnlineExamPage: React.FC = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    apiFetch(`/portal/attempts/${attemptId}`)
      .then((res) => {
        if (res.finished) {
          navigate('/my-results', { replace: true });
          return;
        }
        setExam(res.attempt);
        setQuestions(res.questions || []);
        setAnswers(res.answers || {});
        setRemaining(res.remainingSeconds);
      })
      .catch((err) => setError(err.message));
  }, [attemptId, navigate]);

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (submitting) return;
      setSubmitting(true);
      try {
        await apiFetch(`/portal/attempts/${attemptId}/submit`, {
          method: 'POST',
          body: JSON.stringify({ autoSubmitted: auto }),
        });
        navigate('/my-results', { replace: true });
      } catch (err: any) {
        setError(err.message);
        setSubmitting(false);
      }
    },
    [attemptId, navigate, submitting]
  );

  useEffect(() => {
    if (remaining === null) return;
    if (remaining <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmit(true);
      }
      return;
    }
    const timer = setInterval(() => {
      setRemaining((prev) => (prev !== null ? Math.max(0, prev - 1) : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remaining, handleSubmit]);

  const selectOption = async (questionId: number, opt: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: opt }));
    try {
      await apiFetch(`/portal/attempts/${attemptId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ questionId, selectedOption: opt }),
      });
    } catch {
      // keep local selection; will retry on next action
    }
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (error) {
    return (
      <div style={{ padding: 32 }}>
        <div className="alert-error">{error}</div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/my-exams')}>
          Back to My Exams
        </button>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return <div style={{ padding: 32 }}>Loading examination...</div>;
  }

  const currentQ = questions[currentIdx];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  return (
    <div className="exam-runner">
      <header className="exam-runner-header">
        <div>
          <div style={{ fontWeight: 700, fontSize: 17 }}>{exam.exam_name}</div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            {exam.exam_code} • Question {currentIdx + 1} of {questions.length}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className={`exam-timer ${remaining !== null && remaining <= 120 ? 'urgent' : ''}`}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={18} /> {remaining !== null ? formatTime(remaining) : '--:--'}
            </span>
          </div>
          <button type="button" className="btn btn-success" onClick={() => setConfirmOpen(true)}>
            <Send size={15} /> Submit Exam
          </button>
        </div>
      </header>

      <div className="exam-runner-body">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: 'var(--text-muted)', fontSize: 12 }}>
              <span>Question {currentIdx + 1} ({currentQ.subject})</span>
              <span>Marks: +{currentQ.marks} {Number(currentQ.negative_marks) > 0 ? `/ -${currentQ.negative_marks}` : ''}</span>
            </div>

            <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 20, lineHeight: 1.5 }}>
              {currentQ.question_text}
            </h2>

            <div>
              {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                const isSelected = answers[currentQ.id] === opt;
                return (
                  <div
                    key={opt}
                    className={`option-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectOption(currentQ.id, opt)}
                  >
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                        background: isSelected ? 'var(--primary)' : '#fff',
                        color: isSelected ? '#fff' : 'var(--text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 12,
                        flexShrink: 0,
                      }}
                    >
                      {opt}
                    </div>
                    <div style={{ fontSize: 15 }}>{currentQ[`option_${opt.toLowerCase()}`]}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button type="button" className="btn btn-success" onClick={() => setConfirmOpen(true)}>
                <CheckCircle size={16} /> Finish & Submit
              </button>
            )}
          </div>
        </div>

        <aside className="card" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Question Navigator</h3>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, marginBottom: 14, color: 'var(--text-muted)' }}>
            <span><strong style={{ color: 'var(--success)' }}>{answeredCount}</strong> Answered</span>
            <span><strong>{questions.length - answeredCount}</strong> Not Answered</span>
          </div>
          <div className="q-palette">
            {questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`q-num-btn ${isAnswered ? 'answered' : ''} ${idx === currentIdx ? 'current' : ''}`}
                  onClick={() => setCurrentIdx(idx)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 14 }}>
            Your answers are auto-saved as you select them.
          </p>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        title="Confirm Exam Submission"
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmOpen(false)}>
              Continue Exam
            </button>
            <button type="button" className="btn btn-success" onClick={() => handleSubmit(false)} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Confirm & Submit'}
            </button>
          </>
        }
      >
        <p style={{ marginBottom: 10 }}>
          You have answered <strong>{answeredCount}</strong> out of <strong>{questions.length}</strong> questions.
        </p>
        {questions.length - answeredCount > 0 && (
          <p style={{ color: 'var(--warning)', fontWeight: 500 }}>
            {questions.length - answeredCount} question(s) are still unanswered.
          </p>
        )}
        <p style={{ marginTop: 10, color: 'var(--text-muted)' }}>
          Once submitted, you cannot change your answers.
        </p>
      </Modal>
    </div>
  );
};

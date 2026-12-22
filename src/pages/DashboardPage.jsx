import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Database,
  ExternalLink,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import {
  STATUS_OPTIONS,
  formatInterviewDate,
  formatInterviewTime,
  getInitials,
  getScoreColor,
} from '../lib/format.js';
import InterviewModal from '../components/InterviewModal.jsx';
import EnvironmentView from '../components/EnvironmentView.jsx';

const EMPTY_STATS = {
  total: 0,
  scheduled: 0,
  inProgress: 0,
  completed: 0,
  passed: 0,
  rejected: 0,
  avgScore: null,
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeNav, setActiveNav] = useState('overview'); // overview | scheduled | completed | passed | environment
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [interviews, setInterviews] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [health, setHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const data = await api.health();
      setHealth(data);
    } catch (err) {
      setHealth({
        status: err.code === 'DB_NOT_CONFIGURED' ? 'unconfigured' : 'error',
        error: err.message,
      });
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  const fetchInterviews = useCallback(async () => {
    try {
      setError('');
      setLoading(true);
      const data = await api.listInterviews({
        status: statusFilter,
        search: debouncedSearch,
      });
      setInterviews(data.interviews || []);
      setStats(data.stats || EMPTY_STATS);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      setError(err.message || 'Could not load interviews.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, navigate]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const nextUpcoming = useMemo(() => {
    const now = Date.now() - 15 * 60 * 1000;
    return interviews
      .filter((item) => item.status === 'scheduled' && new Date(item.scheduledAt).getTime() >= now)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];
  }, [interviews]);

  function handleNavSelect(key) {
    setActiveNav(key);
    setSidebarOpen(false);
    if (key === 'overview') setStatusFilter('all');
    if (key === 'scheduled') setStatusFilter('scheduled');
    if (key === 'completed') setStatusFilter('completed');
    if (key === 'passed') setStatusFilter('passed');
  }

  function handleOpenCreate() {
    setEditingInterview(null);
    setModalOpen(true);
  }

  function handleOpenEdit(item) {
    setEditingInterview(item);
    setModalOpen(true);
  }

  async function handleSaveInterview(payload, id) {
    if (id) {
      await api.updateInterview(id, payload);
    } else {
      await api.createInterview(payload);
    }
    await fetchInterviews();
  }

  async function handleQuickStatus(item, nextStatus) {
    if (item.status === nextStatus) return;
    setBusyId(item.id);
    try {
      await api.updateInterview(item.id, { status: nextStatus });
      await fetchInterviews();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete the interview with ${item.candidateName} (${item.roleTitle})?`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    try {
      await api.deleteInterview(item.id);
      await fetchInterviews();
    } catch (err) {
      setError(err.message || 'Failed to delete interview.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const passRate =
    stats.passed + stats.rejected > 0
      ? Math.round((stats.passed / (stats.passed + stats.rejected)) * 100)
      : null;

  const isEnvView = activeNav === 'environment';
  const pageTitle = isEnvView
    ? 'Environment & TiDB Setup'
    : activeNav === 'scheduled'
      ? 'Scheduled Interviews'
      : activeNav === 'completed'
        ? 'Completed Rounds'
        : activeNav === 'passed'
          ? 'Passed Candidates'
          : 'Interview Dashboard';

  const healthDotClass =
    health?.status === 'ok' ? 'dot dot-ok' : health?.status === 'unconfigured' ? 'dot dot-warn' : 'dot dot-error';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-left">
            <span className="brand-logo-box">
              <Layers size={18} />
            </span>
            <span>PrepPulse</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-nav-label">Workspace</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-item ${activeNav === 'overview' ? 'active' : ''}`}
            onClick={() => handleNavSelect('overview')}
          >
            <span className="nav-item-left">
              <LayoutDashboard size={17} />
              Overview
            </span>
            <span className="nav-badge">{stats.total}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'scheduled' ? 'active' : ''}`}
            onClick={() => handleNavSelect('scheduled')}
          >
            <span className="nav-item-left">
              <CalendarClock size={17} />
              Scheduled
            </span>
            <span className="nav-badge">{stats.scheduled}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'completed' ? 'active' : ''}`}
            onClick={() => handleNavSelect('completed')}
          >
            <span className="nav-item-left">
              <ClipboardList size={17} />
              Completed
            </span>
            <span className="nav-badge">{stats.completed}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeNav === 'passed' ? 'active' : ''}`}
            onClick={() => handleNavSelect('passed')}
          >
            <span className="nav-item-left">
              <CheckCircle2 size={17} />
              Passed
            </span>
            <span className="nav-badge">{stats.passed}</span>
          </button>

          <div className="sidebar-nav-label" style={{ marginTop: 18 }}>
            Infrastructure
          </div>
          <button
            type="button"
            className={`nav-item ${activeNav === 'environment' ? 'active' : ''}`}
            onClick={() => handleNavSelect('environment')}
          >
            <span className="nav-item-left">
              <Database size={17} />
              Environment &amp; DB
            </span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <span className="avatar">{getInitials(user?.name)}</span>
            <div className="user-meta">
              <div className="user-name">{user?.name || 'User'}</div>
              <div className="user-role">{user?.role || user?.email}</div>
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={handleLogout}>
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="page-title">{pageTitle}</h1>
              <p className="page-subtitle">
                Welcome back, {user?.name?.split(' ')[0] || 'there'} ·{' '}
                {isEnvView
                  ? 'Vercel + TiDB Cloud configuration'
                  : 'Track rounds, scores, and hiring outcomes'}
              </p>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="db-pill"
              onClick={() => handleNavSelect('environment')}
              title="Inspect TiDB connection status"
            >
              <span className={healthDotClass} />
              <span className="db-pill-label">
                {health?.status === 'ok' ? 'TiDB Connected' : 'DB Status'}
              </span>
            </button>

            {!isEnvView && (
              <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreate}>
                <Plus size={16} />
                Schedule Interview
              </button>
            )}
          </div>
        </header>

        <main className="content">
          {isEnvView ? (
            <EnvironmentView
              health={health}
              checkingHealth={checkingHealth}
              onRecheck={checkHealth}
            />
          ) : (
            <>
              {error && (
                <div className="alert alert-error" role="alert">
                  <AlertCircle size={17} />
                  <span>{error}</span>
                </div>
              )}

              <section className="kpi-grid" aria-label="Interview summary metrics">
                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Total Interviews</div>
                    <div className="kpi-value">{stats.total}</div>
                    <div className="kpi-sub">
                      {stats.inProgress > 0 ? `${stats.inProgress} in progress` : 'All tracked rounds'}
                    </div>
                  </div>
                  <span className="kpi-icon kpi-icon-indigo">
                    <ClipboardList size={19} />
                  </span>
                </div>

                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Scheduled</div>
                    <div className="kpi-value">{stats.scheduled}</div>
                    <div className="kpi-sub">Ready for interview</div>
                  </div>
                  <span className="kpi-icon kpi-icon-blue">
                    <Calendar size={19} />
                  </span>
                </div>

                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Passed Candidates</div>
                    <div className="kpi-value">{stats.passed}</div>
                    <div className="kpi-sub">
                      {passRate !== null ? `${passRate}% pass rate` : 'No final decisions yet'}
                    </div>
                  </div>
                  <span className="kpi-icon kpi-icon-green">
                    <CheckCircle2 size={19} />
                  </span>
                </div>

                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Average Score</div>
                    <div className="kpi-value">
                      {stats.avgScore !== null ? `${stats.avgScore}` : '—'}
                    </div>
                    <div className="kpi-sub">
                      {stats.avgScore !== null ? 'Out of 100 points' : 'Score rounds to track'}
                    </div>
                  </div>
                  <span className="kpi-icon kpi-icon-amber">
                    <TrendingUp size={19} />
                  </span>
                </div>
              </section>

              {nextUpcoming && activeNav === 'overview' && (
                <section className="spotlight-card">
                  <div className="spotlight-left">
                    <span className="spotlight-badge">
                      <Video size={18} />
                    </span>
                    <div>
                      <div className="spotlight-kicker">Next Upcoming Interview</div>
                      <div className="spotlight-title">
                        {nextUpcoming.candidateName} — {nextUpcoming.roleTitle}
                      </div>
                      <div className="spotlight-meta">
                        {nextUpcoming.roundName} · {formatInterviewDate(nextUpcoming.scheduledAt)} at{' '}
                        {formatInterviewTime(nextUpcoming.scheduledAt)} ({nextUpcoming.durationMinutes} min)
                      </div>
                    </div>
                  </div>

                  <div className="spotlight-actions">
                    {nextUpcoming.meetingLink && (
                      <a
                        href={nextUpcoming.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        Join Call
                        <ExternalLink size={14} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEdit(nextUpcoming)}
                    >
                      Details
                    </button>
                  </div>
                </section>
              )}

              <section className="panel">
                <div className="panel-toolbar">
                  <div className="filter-pills" role="tablist" aria-label="Filter by status">
                    <button
                      type="button"
                      className={`pill ${statusFilter === 'all' ? 'active' : ''}`}
                      onClick={() => {
                        setStatusFilter('all');
                        setActiveNav('overview');
                      }}
                    >
                      All
                    </button>
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`pill ${statusFilter === opt.value ? 'active' : ''}`}
                        onClick={() => setStatusFilter(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="toolbar-controls">
                    <div className="search-box">
                      <Search size={15} />
                      <input
                        type="search"
                        className="input"
                        placeholder="Search candidate, role..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        aria-label="Search interviews"
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
                      onClick={fetchInterviews}
                      title="Refresh list"
                      aria-label="Refresh interviews"
                    >
                      <RefreshCw size={15} className={loading ? 'spin' : ''} />
                    </button>
                  </div>
                </div>

                {loading && interviews.length === 0 ? (
                  <div className="empty-state">
                    <Loader2 size={24} className="spin" color="#4f46e5" />
                    <p>Loading interviews from TiDB...</p>
                  </div>
                ) : interviews.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">
                      <CalendarClock size={22} />
                    </span>
                    <h3>No interviews found</h3>
                    <p>
                      {debouncedSearch || statusFilter !== 'all'
                        ? 'Try clearing your search or status filter to see more interviews.'
                        : 'Schedule your first candidate interview to start tracking progress here.'}
                    </p>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreate}>
                      <Plus size={15} />
                      Schedule Interview
                    </button>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>Role &amp; Team</th>
                          <th>Round</th>
                          <th>Schedule</th>
                          <th>Status</th>
                          <th>Score</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {interviews.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <div className="candidate-cell">
                                <span className="avatar avatar-lg">
                                  {getInitials(item.candidateName)}
                                </span>
                                <div>
                                  <div className="candidate-name">{item.candidateName}</div>
                                  <div className="candidate-email">
                                    {item.candidateEmail || 'No email provided'}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td>
                              <div className="role-title">{item.roleTitle}</div>
                              <div className="role-team">
                                {item.companyOrTeam || 'General'}
                              </div>
                            </td>

                            <td>
                              <div className="role-title">{item.roundName}</div>
                              <div className="role-team">
                                {item.interviewerName || 'Unassigned'}
                              </div>
                            </td>

                            <td>
                              <div className="schedule-date">
                                {formatInterviewDate(item.scheduledAt)}
                              </div>
                              <div className="schedule-sub">
                                {formatInterviewTime(item.scheduledAt)} · {item.durationMinutes}m
                              </div>
                            </td>

                            <td>
                              <select
                                className={`status-select status-${item.status}`}
                                value={item.status}
                                disabled={busyId === item.id}
                                onChange={(e) => handleQuickStatus(item, e.target.value)}
                                aria-label={`Status for ${item.candidateName}`}
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td>
                              {item.score !== null && item.score !== undefined ? (
                                <div className="score-wrap">
                                  <div className="score-track">
                                    <div
                                      className="score-fill"
                                      style={{
                                        width: `${item.score}%`,
                                        backgroundColor: getScoreColor(item.score),
                                      }}
                                    />
                                  </div>
                                  <strong>{item.score}</strong>
                                </div>
                              ) : (
                                <span style={{ color: '#98a2b3' }}>—</span>
                              )}
                            </td>

                            <td>
                              <div className="row-actions">
                                {item.meetingLink && (
                                  <a
                                    href={item.meetingLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn btn-ghost btn-icon"
                                    title="Open meeting link"
                                    aria-label={`Join meeting for ${item.candidateName}`}
                                  >
                                    <Video size={15} />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-icon"
                                  onClick={() => handleOpenEdit(item)}
                                  title="Edit interview"
                                  aria-label={`Edit ${item.candidateName}`}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-icon"
                                  onClick={() => handleDelete(item)}
                                  disabled={busyId === item.id}
                                  title="Delete interview"
                                  aria-label={`Delete ${item.candidateName}`}
                                >
                                  <Trash2 size={15} color="#b42318" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      <InterviewModal
        open={modalOpen}
        initialData={editingInterview}
        defaultInterviewer={user?.name}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveInterview}
      />
    </div>
  );
}

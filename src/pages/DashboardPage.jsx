import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getUsername } from "../auth";
import { getPredictions, logout } from "../api";
import PredictionCard from "../components/PredictionCard";
import TrainPanel from "../components/TrainPanel";

const PAGE_SIZES = [12, 24, 48];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [username] = useState(() => getUsername() || "admin");
  const [emailFilter, setEmailFilter] = useState("");
  const [feedbackFilter, setFeedbackFilter] = useState("all");
  const [pageSize, setPageSize] = useState(24);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [selectedMap, setSelectedMap] = useState(() => new Map());

  const selectedIds = useMemo(
    () => Array.from(selectedMap.keys()),
    [selectedMap],
  );

  function toggleSelect(item) {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, item);
      }
      return next;
    });
  }

  function selectAllOnPage() {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const item of predictions) {
        next.set(item.id, item);
      }
      return next;
    });
  }

  function deselectAllOnPage() {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      for (const item of predictions) {
        next.delete(item.id);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedMap(new Map());
  }

  const loadPredictions = useCallback(async () => {
    setLoading(true);
    setError("");

    const params = {
      limit: String(pageSize),
      offset: String(offset),
    };

    if (emailFilter.trim()) {
      params.usermail = emailFilter.trim();
    }
    if (feedbackFilter === "with") {
      params.has_feedback = "true";
    } else if (feedbackFilter === "without") {
      params.has_feedback = "false";
    }

    try {
      const json = await getPredictions(params);
      setData(json);
    } catch (err) {
      setError(
        err.message ||
          "Could not load uploads. Check that the FastAPI server is running and ADMIN_API_KEY is set.",
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [emailFilter, feedbackFilter, offset, pageSize]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions]);

  function handleLogout() {
    setLoggingOut(true);
    logout();
    navigate("/login", { replace: true });
  }

  const total = data?.total ?? 0;
  const predictions = data?.predictions ?? [];
  const start = predictions.length ? offset + 1 : 0;
  const end = offset + predictions.length;
  const allOnPageSelected =
    predictions.length > 0 && predictions.every((item) => selectedMap.has(item.id));

  const userInitial = (username || "A").charAt(0).toUpperCase();

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div className="dashboard-header__brand">
          <p className="brand">Deer Age</p>
          <h1>Admin Dashboard</h1>
          <p className="muted dashboard-header__tagline">
            Uploaded images with user info and feedback
          </p>
        </div>
        <div className="dashboard-header__user">
          <div className="user-chip" title={username}>
            <span className="user-chip__avatar" aria-hidden="true">
              {userInitial}
            </span>
            <span className="user-chip__name">{username}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <TrainPanel
        selectedCount={selectedIds.length}
        selectedIds={selectedIds}
        onClearSelection={clearSelection}
      />

      <section className="filters card">
        <h2>Filters</h2>
        <div className="filters-grid">
          <div>
            <label className="label" htmlFor="email-filter">
              User email
            </label>
            <input
              id="email-filter"
              className="input"
              value={emailFilter}
              onChange={(e) => {
                setOffset(0);
                setEmailFilter(e.target.value);
              }}
              placeholder="Filter by email"
            />
          </div>

          <div>
            <label className="label" htmlFor="feedback-filter">
              Feedback
            </label>
            <select
              id="feedback-filter"
              className="select"
              value={feedbackFilter}
              onChange={(e) => {
                setOffset(0);
                setFeedbackFilter(e.target.value);
              }}
            >
              <option value="all">All</option>
              <option value="with">With feedback</option>
              <option value="without">Without feedback</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="page-size">
              Rows per page
            </label>
            <select
              id="page-size"
              className="select"
              value={pageSize}
              onChange={(e) => {
                setOffset(0);
                setPageSize(Number(e.target.value));
              }}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="pagination-bar">
        <p className="pagination-bar__info muted">
          <span className="pagination-bar__summary">
            <strong>{total}</strong> matching · <strong>{predictions.length}</strong> on
            this page · showing <strong>{start}–{end}</strong>
          </span>
          {selectedIds.length > 0 ? (
            <span className="pagination-bar__selected">{selectedIds.length} selected</span>
          ) : null}
        </p>
        <div className="pagination-actions">
          <label className="select-all-checkbox">
            <input
              type="checkbox"
              checked={allOnPageSelected}
              onChange={() => (allOnPageSelected ? deselectAllOnPage() : selectAllOnPage())}
              disabled={loading || predictions.length === 0}
            />
            <span className="select-all-checkbox__label">All on page</span>
          </label>
          <div className="pagination-nav">
            <button
              type="button"
              className="btn btn-icon btn-secondary"
              onClick={() => setOffset(Math.max(0, offset - pageSize))}
              disabled={offset === 0 || loading}
              aria-label="Previous page"
              title="Previous page"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"
                />
              </svg>
            </button>
            <button
              type="button"
              className="btn btn-icon btn-secondary"
              onClick={() => setOffset(offset + pageSize)}
              disabled={loading || end >= total}
              aria-label="Next page"
              title="Next page"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="center-text muted">Loading uploads...</p>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : predictions.length === 0 ? (
        <div className="info-box">No uploads found for the current filters.</div>
      ) : (
        <section className="prediction-grid">
          {predictions.map((item) => (
            <PredictionCard
              key={item.id}
              item={item}
              selected={selectedMap.has(item.id)}
              onToggleSelect={toggleSelect}
            />
          ))}
        </section>
      )}
    </main>
  );
}

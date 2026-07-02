import { useCallback, useEffect, useState } from "react";
import { createTrainCsv, getTrainStatus, startTraining } from "../api";

export default function TrainPanel({
  selectedCount,
  selectedIds,
  onClearSelection,
}) {
  const [status, setStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [creatingCsv, setCreatingCsv] = useState(false);
  const [startingTrain, setStartingTrain] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadStatus = useCallback(async () => {
    try {
      const data = await getTrainStatus();
      setStatus(data);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load training status");
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
    const timer = setInterval(loadStatus, 5000);
    return () => clearInterval(timer);
  }, [loadStatus]);

  async function handleCreateCsv() {
    setCreatingCsv(true);
    setMessage("");
    setError("");

    try {
      const result = await createTrainCsv(selectedIds);
      setMessage(
        `Created train CSV with ${result.row_count} rows (${result.skipped} skipped).`,
      );
      await loadStatus();
    } catch (err) {
      setError(err.message || "Failed to create train CSV");
    } finally {
      setCreatingCsv(false);
    }
  }

  async function handleStartTrain() {
    setStartingTrain(true);
    setMessage("");
    setError("");

    try {
      const result = await startTraining();
      if (result.ok) {
        setMessage("Training completed on the server.");
      } else {
        setError(result.stderr || result.stdout || "Training failed on the server.");
      }
      await loadStatus();
    } catch (err) {
      setError(err.message || "Failed to start training");
    } finally {
      setStartingTrain(false);
    }
  }

  const lastHistory = status?.last_run?.history;
  const lastEpoch = Array.isArray(lastHistory) ? lastHistory[lastHistory.length - 1] : null;

  return (
    <section className="train-panel card">
      <div className="train-panel__top">
        <div className="train-panel__intro">
          <h2>Model Training</h2>
          <p className="muted">
            Select images, then create a CSV from the selected IDs.
          </p>
          <p className="train-panel__selection">
            <span className="train-panel__selection-count">{selectedCount}</span>
            <span className="muted">
              image{selectedCount === 1 ? "" : "s"} selected
            </span>
          </p>
        </div>
        <div className="train-panel__actions">
          <button
            type="button"
            className="btn btn-secondary train-panel__btn"
            onClick={onClearSelection}
            disabled={selectedCount === 0 || creatingCsv}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn btn-secondary train-panel__btn"
            onClick={handleCreateCsv}
            disabled={creatingCsv || selectedCount === 0}
          >
            {creatingCsv ? "Creating…" : "Create CSV"}
          </button>
          <button
            type="button"
            className="btn btn-primary train-panel__btn"
            onClick={handleStartTrain}
            disabled={startingTrain || !status?.csv_exists}
          >
            {startingTrain ? "Training…" : "Train"}
          </button>
        </div>
      </div>

      {message ? <div className="success-box">{message}</div> : null}
      {error ? <div className="error-box">{error}</div> : null}

      <div className="train-panel__stats train-panel__stats--compact">
        <div className="train-panel__stat">
          <p className="muted">Status</p>
          <p className="train-panel__value">
            {loadingStatus ? "Loading..." : status?.status || "idle"}
          </p>
        </div>
        <div className="train-panel__stat">
          <p className="muted">CSV rows</p>
          <p className="train-panel__value">{status?.csv_row_count ?? 0}</p>
        </div>
        <div className="train-panel__stat">
          <p className="muted">Last val accuracy</p>
          <p className="train-panel__value">
            {lastEpoch?.val_acc != null ? `${(lastEpoch.val_acc * 100).toFixed(1)}%` : "—"}
          </p>
        </div>
      </div>
    </section>
  );
}

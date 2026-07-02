import { useState } from "react";
import { imageUrl } from "../api";
import ImageLightbox from "./ImageLightbox";

function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export default function PredictionCard({
  item,
  selected = false,
  onToggleSelect,
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const usermail = item.usermail || "anonymous";
  const hasFeedback = Boolean(item.exact_age || item.feedback);
  const src = imageUrl(item.saved_image_url);
  const confidence = item.prediction.confidence;
  const alt = item.original_filename || `Upload #${item.id}`;
  const createdAt = formatDateTime(item.created_at);

  return (
    <article className={`prediction-card card${selected ? " prediction-card--selected" : ""}`}>
      <label className="prediction-card__select">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect?.(item)}
        />
        <span>Select</span>
      </label>

      <div className="prediction-card__image">
        {src ? (
          <button
            type="button"
            className="prediction-card__image-btn"
            onClick={() => setLightboxOpen(true)}
            aria-label={`View full size: ${alt}`}
          >
            <img src={src} alt={alt} />
          </button>
        ) : (
          <span>Image not available</span>
        )}
      </div>

      {lightboxOpen && src ? (
        <ImageLightbox src={src} alt={alt} onClose={() => setLightboxOpen(false)} />
      ) : null}

      <div className="prediction-card__body">
        <div className="prediction-card__header">
          <div>
            <p className="prediction-card__user">{usermail}</p>
            <time className="prediction-card__date" dateTime={item.created_at}>
              {createdAt}
            </time>
          </div>
        </div>

        <dl className="prediction-card__stats">
          <div>
            <dt>Estimated age</dt>
            <dd>{item.prediction.age_estimate ?? "—"}</dd>
          </div>
          <div>
            <dt>Confidence</dt>
            <dd>
              {confidence != null
                ? confidence <= 1
                  ? `${(confidence * 100).toFixed(0)}%`
                  : confidence
                : "—"}
            </dd>
          </div>
        </dl>

        <div className="prediction-card__feedback">
          <p className="prediction-card__feedback-title">Feedback</p>
          {hasFeedback ? (
            <>
              {item.exact_age ? <p>Exact age: {item.exact_age}</p> : null}
              {item.feedback ? <p>{item.feedback}</p> : null}
            </>
          ) : (
            <p className="muted">No feedback yet</p>
          )}
        </div>
      </div>
    </article>
  );
}

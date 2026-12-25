import "./academy-feedback.css";

export default function AcademyLoader({ label = "Loading Little Academy", variant = "page" }) {
  return (
    <div className={`academy-loading academy-loading-${variant}`} role="status" aria-label={label}>
      <span className="academy-loading-stage" aria-hidden="true">
        <span className="academy-loading-shadow" />
        <span className="academy-loading-book">
          <span className="academy-loading-cover academy-loading-left" />
          <span className="academy-loading-cover academy-loading-right" />
          <span className="academy-loading-pages academy-loading-left" />
          <span className="academy-loading-pages academy-loading-right" />
          <span className="academy-loading-leaf" />
          <span className="academy-loading-spine" />
        </span>
        <span className="academy-loading-glint academy-loading-glint-one" />
        <span className="academy-loading-glint academy-loading-glint-two" />
      </span>
      {label && <span className="academy-loading-label">{label}</span>}
    </div>
  );
}

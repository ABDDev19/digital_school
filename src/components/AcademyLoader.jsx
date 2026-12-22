import MascotIllustration from "./MascotIllustration.jsx";

export default function AcademyLoader({
  label = "Loading Little Academy",
  variant = "page",
}) {
  return (
    <div
      className={`academy-loader ${variant === "inline" ? "academy-loader-inline" : ""} ${variant === "compact" ? "academy-loader-compact" : ""}`}
      role="status"
      aria-label={label}>
      <span className="academy-loader-stage" aria-hidden="true">
        <span className="academy-loader-orbit academy-loader-orbit-back" />
        <span className="academy-loader-orbit academy-loader-orbit-front" />
        <span className="academy-loader-shadow" />
        <span className="academy-loader-mark">
          <MascotIllustration type="owl" />
        </span>
        <span className="academy-loader-spark academy-loader-spark-one" />
        <span className="academy-loader-spark academy-loader-spark-two" />
      </span>
      {label && <span className="academy-loader-label">{label}</span>}
    </div>
  );
}

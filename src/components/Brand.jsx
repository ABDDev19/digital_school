import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import MascotIllustration from "./MascotIllustration.jsx";

export default function Brand({ compact = false }) {
  const { t } = useApp();
  return (
    <Link
      to="/"
      className={`brand ${compact ? "brand-compact" : ""}`}
      aria-label={t("brandHome")}>
      <span className="brand-mark">
        <MascotIllustration type="owl" />
      </span>
      <span className="brand-copy">
        <strong>{t("brand")}</strong>
        {!compact && <small>{t("slogan")}</small>}
      </span>
    </Link>
  );
}

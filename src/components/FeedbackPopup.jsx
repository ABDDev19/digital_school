import { useEffect, useRef } from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { localizeCopy } from "../i18nContent.js";
import "./academy-feedback.css";

const copy = {
  en: { confirm: "Confirm", cancel: "Cancel", close: "Close", title: "Please confirm" },
  fa: { confirm: "تأیید", cancel: "لغو", close: "بستن", title: "لطفاً تأیید کنید" },
  ps: { confirm: "تایید", cancel: "لغوه", close: "تړل", title: "مهرباني وکړئ تایید کړئ" },
};

function ConfirmationPopup({ request, language, onAnswer }) {
  const dialogRef = useRef(null);
  const labels = copy[language] || copy.en;
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      previousFocus?.focus?.();
    };
  }, []);
  return (
    <dialog ref={dialogRef} className="academy-confirm" aria-labelledby="academy-confirm-title" aria-describedby="academy-confirm-message"
      onCancel={(event) => { event.preventDefault(); onAnswer(false); }}
      onClick={(event) => { if (event.target === event.currentTarget) onAnswer(false); }}>
      <div className="academy-confirm-content">
        <span className={`academy-feedback-icon ${request.tone === "danger" ? "is-danger" : "is-info"}`}><CircleAlert size={23} /></span>
        <h2 id="academy-confirm-title">{request.title || labels.title}</h2>
        <p id="academy-confirm-message">{localizeCopy(language, request.message)}</p>
        <div className="academy-confirm-actions">
          <button type="button" autoFocus onClick={() => onAnswer(false)} className="academy-feedback-cancel">{labels.cancel}</button>
          <button type="button" onClick={() => onAnswer(true)} className={request.tone === "danger" ? "academy-feedback-danger" : "academy-feedback-confirm"}>{request.confirmLabel || labels.confirm}</button>
        </div>
      </div>
    </dialog>
  );
}

function NoticePopup({ notice, language, onDismiss }) {
  const labels = copy[language] || copy.en;
  const Icon = notice.tone === "error" ? CircleAlert : notice.tone === "success" ? CheckCircle2 : Info;
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(notice.id), notice.tone === "error" ? 10000 : 6000);
    return () => window.clearTimeout(timer);
  }, [notice.id, notice.tone, onDismiss]);
  return (
    <div className={`academy-notice academy-notice-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>
      <span className="academy-feedback-icon"><Icon size={20} /></span>
      <p>{localizeCopy(language, notice.message)}</p>
      <button type="button" onClick={() => onDismiss(notice.id)} aria-label={labels.close}><X size={17} /></button>
    </div>
  );
}

export default function FeedbackPopup({ request, notices, language, onAnswer, onDismiss }) {
  return <>
    <div className="academy-notice-stack">
      {notices.map((notice) => <NoticePopup key={notice.id} notice={notice} language={language} onDismiss={onDismiss} />)}
    </div>
    {request && <ConfirmationPopup key={request.id} request={request} language={language} onAnswer={onAnswer} />}
  </>;
}

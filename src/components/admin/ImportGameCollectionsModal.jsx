import { useState } from "react";
import { Archive, LoaderCircle, UploadCloud, X } from "lucide-react";
import { importGameCollection } from "../../lib/gameUploads.js";

async function fileFingerprint(file) {
  if (!globalThis.crypto?.subtle) return `${file.name}:${file.size}:${file.lastModified}`;
  const bytes = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function failureSummary(error) {
  const code = typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code) ? error.code : "";
  const status = Number.isInteger(error?.status) ? `HTTP ${error.status}` : "";
  const message = typeof error?.message === "string"
    ? error.message.replace(/https?:\/\/\S+/g, "[link]").replace(/[\r\n]+/g, " ").slice(0, 180)
    : "";
  return [code, status, message].filter(Boolean).join(" · ") || "Request failed";
}

export default function ImportGameCollectionsModal({ t, onClose, onImported }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ index: 0, total: 0, name: "", phase: "" });
  const [error, setError] = useState("");

  const importCollections = async () => {
    if (!files.length || busy) return;
    setBusy(true);
    setError("");
    let created = 0;
    let skipped = 0;
    let ignored = 0;
    const seen = new Set();
    const failures = [];
    const list = [...files];

    for (const [index, file] of list.entries()) {
      setProgress({ index: index + 1, total: list.length, name: file.name, phase: "upload" });
      try {
        const fingerprint = await fileFingerprint(file);
        if (seen.has(fingerprint)) {
          skipped += 1;
          continue;
        }
        seen.add(fingerprint);
        const result = await importGameCollection(file, (percentage, phase) => {
          setProgress({ index: index + 1, total: list.length, name: file.name, phase, percentage });
        });
        created += result.created || 0;
        skipped += result.skipped || 0;
        ignored += result.ignored || 0;
      } catch (error) {
        failures.push(`${file.name} (${failureSummary(error)})`);
      }
    }

    setBusy(false);
    setProgress({ index: list.length, total: list.length, name: "", phase: "complete", percentage: 100 });
    if (created || skipped) await onImported({ created, skipped, ignored });
    if (failures.length) setError(`${t("collectionImportFailure")} ${failures.join(", ")}`);
    else if (!created && !skipped) setError(t("collectionImportEmpty"));
  };

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-[#171428]/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}>
      <section className="my-4 w-full max-w-xl rounded-2xl border border-white/70 bg-white p-5 shadow-2xl sm:p-7" role="dialog" aria-modal="true" aria-labelledby="collection-import-title">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#eef8f5] text-[#087f83]"><Archive size={20} /></span>
            <div><h2 id="collection-import-title" className="m-0 text-xl font-bold text-[#2d2741]">{t("collectionImporterTitle")}</h2><p className="mb-0 mt-1 text-sm leading-5 text-[#777087]">{t("collectionImporterIntro")}</p></div>
          </div>
          <button type="button" disabled={busy} onClick={onClose} aria-label={t("cancel")} className="grid size-9 shrink-0 place-items-center rounded-lg text-[#817a8f] hover:bg-[#f4f1f8] disabled:opacity-50"><X size={18} /></button>
        </header>

        <label className="block cursor-pointer rounded-xl border-2 border-dashed border-[#d5e7e3] bg-[#f8fcfb] p-5 transition hover:border-[#7cbbb1]">
          <input type="file" accept=".zip,application/zip" multiple className="sr-only" disabled={busy} onChange={(event) => setFiles([...(event.target.files || [])])} />
          <span className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-[#087f83] shadow-sm"><UploadCloud size={19} /></span><span className="min-w-0"><b className="block text-sm text-[#3d3653]">{t("collectionSelectFiles")}</b><small className="mt-1 block text-xs leading-5 text-[#777087]">{t("collectionFileHint")}</small></span></span>
        </label>

        {files.length > 0 && <ul className="mt-3 max-h-32 space-y-1 overflow-y-auto rounded-xl border border-[#eeeaf3] bg-[#fbfaff] p-3 text-xs text-[#5d566b]">
          {files.map((file) => <li key={`${file.name}-${file.size}-${file.lastModified}`} className="flex justify-between gap-3"><span className="truncate">{file.name}</span><span className="shrink-0 text-[#8c8598]">{(file.size / (1024 * 1024)).toFixed(1)} MB</span></li>)}
        </ul>}

        {busy && <div className="mt-4 rounded-xl border border-[#e8e5ef] bg-[#fbfaff] p-3" aria-live="polite">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#635b76]"><LoaderCircle size={15} className="animate-spin" />{t("collectionProgress").replace("{current}", String(progress.index)).replace("{total}", String(progress.total))}</div>
          {progress.name && <p className="mb-0 mt-1 truncate text-xs text-[#81798f]">{progress.name}</p>}
          {progress.percentage != null && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eeeaf4]"><div className="h-full rounded-full bg-[#087f83] transition-all" style={{ width: `${progress.percentage}%` }} /></div>}
        </div>}
        {error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}

        <footer className="mt-5 flex justify-end gap-2 border-t border-[#f0edf4] pt-4">
          <button type="button" disabled={busy} onClick={onClose} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{t("cancel")}</button>
          <button type="button" disabled={busy || !files.length} onClick={() => void importCollections()} className="inline-flex items-center gap-2 rounded-xl bg-[#087f83] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#096d72] disabled:opacity-60">
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Archive size={16} />}{busy ? t("importingCollections") : t("importCollections")}
          </button>
        </footer>
      </section>
    </div>
  );
}

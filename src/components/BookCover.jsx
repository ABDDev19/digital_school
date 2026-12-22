import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { apiAssetUrl } from "../lib/api.js";
import { languageLabels, libraryText } from "../lib/libraryCopy.js";

export default function BookCover({ coverUrl, title, subject, grade, contentLanguage, language, className = "" }) {
  const [imageFailed, setImageFailed] = useState(false);
  const contentLanguageName = languageLabels[language]?.[contentLanguage?.toLowerCase()] || contentLanguage;
  const alt = libraryText(language, "bookCoverDescription", { title: title || libraryText(language, "books") });

  useEffect(() => setImageFailed(false), [coverUrl]);

  if (coverUrl && !imageFailed) return <img src={apiAssetUrl(coverUrl)} alt={alt} onError={() => setImageFailed(true)} className={`block object-cover ${className}`} loading="lazy" />;

  return <div role="img" aria-label={alt} className={`relative isolate flex overflow-hidden rounded-2xl bg-gradient-to-br from-[#087f83] via-[#276e78] to-[#514483] text-white shadow-[8px_10px_0_rgba(35,49,60,.14)] ${className}`}>
    <span aria-hidden="true" className="absolute -end-8 -top-10 -z-10 size-32 rounded-full border-[18px] border-white/10" />
    <span aria-hidden="true" className="absolute -bottom-12 -start-10 -z-10 size-36 rotate-12 rounded-[38%] bg-[#f6c742]/20" />
    <div className="flex min-h-full w-full flex-col justify-between p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2 text-[9px] font-bold uppercase tracking-[.13em] text-white/75 sm:text-[10px]">
        <span>Little Academy</span>
        <span className="rounded-full border border-white/25 px-2 py-1">{contentLanguageName}</span>
      </div>
      <div className="my-3">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-[#f6c742] text-[#40305f] shadow-md sm:size-11"><BookOpen size={21} /></span>
        <p className="mb-1 text-[9px] font-bold uppercase tracking-[.16em] text-[#ffe69a]">{grade ? `${libraryText(language, "grade")} ${grade}` : libraryText(language, "books")}</p>
        <h3 className="m-0 line-clamp-4 break-words text-base font-extrabold leading-snug sm:text-lg">{title || libraryText(language, "books")}</h3>
        {subject && <p className="mb-0 mt-2 line-clamp-2 text-[10px] font-medium leading-snug text-white/80 sm:text-xs">{subject}</p>}
      </div>
      <div className="h-1.5 w-12 rounded-full bg-[#f6c742]" />
    </div>
  </div>;
}

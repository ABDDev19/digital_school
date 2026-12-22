import { useEffect } from "react";

export function useCmsMeta(translation) {
  useEffect(() => {
    if (!translation) return undefined;
    const oldTitle = document.title;
    let description = document.querySelector('meta[name="description"]');
    const createdDescription = !description;
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    const oldDescription = description.content;
    const title = translation.seoTitle?.trim() || translation.title?.trim();
    const summary = translation.seoDescription?.trim() || translation.summary?.trim() || translation.body?.text?.trim()?.slice(0, 320);
    if (title) document.title = title;
    if (summary) description.content = summary;
    return () => {
      document.title = oldTitle;
      if (createdDescription) description.remove();
      else description.content = oldDescription;
    };
  }, [translation]);
}

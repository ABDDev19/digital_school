import { useEffect, useState } from "react";
import { apiRequest } from "./api.js";

export function usePublicContent(type, language, limit = 100) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/content?type=${encodeURIComponent(type)}&lang=${encodeURIComponent(language)}&limit=${limit}`)
      .then(({ items: content = [] }) => { if (active) setItems(content); })
      .catch(() => { if (active) setItems([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [type, language, limit]);

  return { items, loading };
}

export function usePublicContentItem(slug, language) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setItem(null);
    setLoading(true);
    apiRequest(`/api/content/${encodeURIComponent(slug)}?lang=${encodeURIComponent(language)}`)
      .then(({ item: content }) => { if (active) setItem(content || null); })
      .catch(() => { if (active) setItem(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, language]);

  return { item, loading };
}

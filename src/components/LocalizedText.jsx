import { cloneElement, isValidElement } from "react";
import { useApp } from "../context/AppContext.jsx";
import { localizeCopy } from "../i18nContent.js";

function localizeNode(node, language) {
  if (typeof node === "string") return localizeCopy(language, node);
  if (Array.isArray(node))
    return node.map((item) => localizeNode(item, language));
  if (!isValidElement(node) || node.type === LocalizedText) return node;

  const children = node.props?.children;
  if (children === undefined) return node;
  return cloneElement(node, undefined, localizeNode(children, language));
}

export default function LocalizedText({ children }) {
  const { language } = useApp();
  return localizeNode(children, language);
}

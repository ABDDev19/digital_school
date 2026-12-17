import { useState } from "react";

export default function Toggle({ defaultChecked = false }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <button
      type="button"
      className={`toggle ${checked ? "on" : ""}`}
      aria-pressed={checked}
      onClick={() => setChecked((value) => !value)}>
      <i />
    </button>
  );
}

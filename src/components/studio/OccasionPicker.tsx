import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { OCCASIONS, OCCASION_GROUPS } from "./occasions";

type Props = { value: string; onPick: (id: string) => void };

const FREE = "custom";

export default function OccasionPicker({ value, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const current = OCCASIONS.find((o) => o.id === value)?.label ?? "Texte libre";

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  const choose = (id: string) => {
    onPick(id);
    setOpen(false);
  };

  const row = (id: string, label: string) => (
    <label key={id} className={`pz-sheet__row${value === id ? " is-on" : ""}`}>
      <input type="radio" name="occasion" checked={value === id} onChange={() => choose(id)} />
      <span className="pz-sheet__txt">{label}</span>
      <span className="pz-sheet__dot" aria-hidden="true" />
    </label>
  );

  return (
    <>
      <button type="button" className="pz__pick" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <small>Occasion</small>
        <span>{current}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3.5 4.5 4.5L6 12.5" />
        </svg>
      </button>
      {open
        ? createPortal(
            <div className="pz-sheet" role="dialog" aria-modal="true" aria-label="Occasion">
              <button type="button" className="pz-sheet__scrim" aria-label="Fermer" onClick={() => setOpen(false)} />
              <div className="pz-sheet__panel">
                <div className="pz-sheet__head">
                  <h2>Occasion</h2>
                  <button type="button" className="pz-sheet__x" aria-label="Fermer" onClick={() => setOpen(false)}>
                    ×
                  </button>
                </div>
                <div className="pz-sheet__body">
                  <div className="pz-sheet__list">{row(FREE, "Texte libre — j’écris mon message")}</div>
                  {OCCASION_GROUPS.map((g) => (
                    <section key={g}>
                      <h3 className="pz-sheet__group">{g}</h3>
                      <div className="pz-sheet__list">
                        {OCCASIONS.filter((o) => o.group === g).map((o) => row(o.id, o.label))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

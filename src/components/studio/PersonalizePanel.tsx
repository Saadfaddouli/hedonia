import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  FONTS,
  INKS,
  MOTIFS,
  PAPERS,
  RIBBONS,
  loadImage,
  tintMaskCanvas,
  type CoverMode,
  type FontId,
  type Personalization,
} from "./personalization";
import {
  OCCASIONS,
  OCCASION_GROUPS,
  PHOTOS,
  photoById,
  photoByUrl,
  type Occasion,
} from "./occasions";
import { uploadStudioAsset } from "./studioUpload";

export type Zone = "cover" | "inner" | "overview";

/** Vignette d'un motif : image directe, ou masque recoloré papier → dorure. */
export type MotifSrc = {
  url: string;
  tint?: boolean;
  paper?: string;
  ink?: string;
};

type Props = {
  p: Personalization;
  onChange: (p: Personalization) => void;
  /** Taille réelle du logo, ex. « 11,9 × 4,2 cm ». */
  logoCm?: string | null;
  /** Corps du message intérieur, ex. « 9,5 mm ». */
  textMm?: string | null;
  /** Motif d'origine du modèle courant. */
  origin: MotifSrc;
  /** Cadre la caméra sur la zone éditée. */
  onZone?: (z: Zone) => void;
  tab: Step;
  onTab: (t: Step) => void;
  /** Contenu + pied de l'étape Commande. */
  order: ReactNode;
  orderFoot: ReactNode;
};

export type Step = "logo" | "colors" | "message" | "finish" | "order";
export const STEPS: [Step, string, Zone][] = [
  ["logo", "Couverture", "cover"],
  ["colors", "Couleurs", "overview"],
  ["message", "Message", "inner"],
  ["finish", "Finitions", "cover"],
  ["order", "Commande", "overview"],
];

const COVER_MODES: [CoverMode, string][] = [
  ["logo", "Logo"],
  ["image", "Photo"],
  ["catalogue", "Motif"],
];
const FONT_IDS = Object.keys(FONTS) as FontId[];

function MotifThumb({ src }: { src: MotifSrc }) {
  const [url, setUrl] = useState(src.tint ? null : src.url);
  useEffect(() => {
    if (!src.tint) {
      setUrl(src.url);
      return;
    }
    let dead = false;
    loadImage(src.url)
      .then((img) => {
        if (!dead)
          setUrl(
            tintMaskCanvas(
              img,
              src.paper ?? "#ffffff",
              src.ink ?? "#000000",
              200,
            ).toDataURL("image/jpeg", 0.85),
          );
      })
      .catch(() => undefined);
    return () => {
      dead = true;
    };
  }, [src.url, src.tint, src.paper, src.ink]);
  return url ? <img src={url} alt="" /> : null;
}

/** Champ texte + icône « Aa » ouvrant la liste des polices en surimpression. */
function FontField({
  value,
  onText,
  font,
  onFont,
  placeholder,
  onFocus,
  multiline,
}: {
  value: string;
  onText: (v: string) => void;
  font: FontId;
  onFont: (f: FontId) => void;
  placeholder: string;
  onFocus?: () => void;
  multiline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !root.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const style = { fontFamily: FONTS[font].css };
  return (
    <div className="pz__field" ref={root}>
      {multiline ? (
        <textarea
          className="pz__input"
          rows={3}
          dir="auto"
          placeholder={placeholder}
          value={value}
          style={style}
          onFocus={onFocus}
          onChange={(e) => onText(e.target.value)}
        />
      ) : (
        <input
          className="pz__input"
          dir="auto"
          placeholder={placeholder}
          value={value}
          style={style}
          onFocus={onFocus}
          onChange={(e) => onText(e.target.value)}
        />
      )}
      <button
        type="button"
        className={`pz__aa${open ? " is-on" : ""}`}
        aria-label="Police"
        aria-expanded={open}
        style={style}
        onClick={() => setOpen(!open)}
      >
        Aa
      </button>
      {open ? (
        <ul className="pz__pop" role="listbox" aria-label="Police">
          {FONT_IDS.map((f) => (
            <li key={f}>
              <button
                type="button"
                role="option"
                aria-selected={font === f}
                className={font === f ? "is-on" : ""}
                style={{ fontFamily: FONTS[f].css }}
                onClick={() => {
                  onFont(f);
                  setOpen(false);
                }}
              >
                <span>{value.split("\n")[0] || FONTS[f].label}</span>
                <small>{FONTS[f].label}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Nuancier ouvert par la pastille arc-en-ciel (8 colonnes, clair → foncé). */
const GRID = [
  "#fff8e7",
  "#f3e2b3",
  "#e6c77a",
  "#d4a94e",
  "#c9a54e",
  "#b08a3a",
  "#8a6a32",
  "#5e4520",
  "#ffffff",
  "#ececec",
  "#c8ccd0",
  "#a7abb0",
  "#7d8186",
  "#55585c",
  "#2e3033",
  "#1a1817",
  "#f7d6d0",
  "#eba8a0",
  "#e0705f",
  "#c3242c",
  "#a11d24",
  "#7a1520",
  "#5a1018",
  "#3a0a10",
  "#f5e0c8",
  "#e8bf94",
  "#d49a63",
  "#b87333",
  "#9a5a28",
  "#7a4420",
  "#5a3018",
  "#3a1e10",
  "#e0eedf",
  "#b5d6b8",
  "#7db594",
  "#3e9a68",
  "#1f7a4c",
  "#1a6a42",
  "#14503a",
  "#0c3424",
  "#dcecf5",
  "#a8cde5",
  "#6aa7d2",
  "#2f7fbf",
  "#1f5fb0",
  "#19405d",
  "#1b2233",
  "#0e1420",
];

function InkRow({
  value,
  onPick,
  label,
}: {
  value: string;
  onPick: (c: string) => void;
  label: string;
}) {
  const custom = !INKS.some((k) => k.color === value) && !GRID.includes(value);
  const raf = useRef(0);
  const live = (c: string) => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => onPick(c.toLowerCase()));
  };
  return (
    <div className="pz__ink-wrap">
      <div className="pz__inks" role="radiogroup" aria-label={label}>
        {INKS.map((k) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={value === k.color}
            title={k.label}
            aria-label={k.label}
            className={`pz__sw${value === k.color ? " is-on" : ""}`}
            style={{ background: k.color }}
            onClick={() => onPick(k.color)}
          />
        ))}
        <label
          title="Couleur libre"
          className={`pz__sw pz__sw-pick${custom ? " is-on" : ""}`}
          style={
            custom
              ? {
                  backgroundImage: `radial-gradient(circle, ${value} 0 42%, transparent 44%), conic-gradient(#e44, #ec4, #4c6, #4ae, #a4e, #e44)`,
                }
              : undefined
          }
        >
          <input
            type="color"
            aria-label="Couleur libre"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
            onChange={(e) => live(e.target.value)}
          />
        </label>
      </div>
      <div
        className="pz__grid"
        role="radiogroup"
        aria-label={`${label} — nuancier`}
      >
        {GRID.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={c}
            className={value === c ? "is-on" : ""}
            style={{ background: c }}
            onClick={() => onPick(c)}
          />
        ))}
        <label className="pz__hex">
          <span style={{ background: value }} />
          <input
            defaultValue={value}
            key={value}
            maxLength={7}
            spellCheck={false}
            aria-label="Code couleur"
            onChange={(e) => {
              const v = e.target.value.trim();
              if (/^#[0-9a-f]{6}$/i.test(v)) onPick(v.toLowerCase());
            }}
          />
        </label>
      </div>
    </div>
  );
}

export default function PersonalizePanel({
  p,
  onChange,
  logoCm,
  textMm,
  origin,
  onZone,
  tab,
  onTab,
  order,
  orderFoot,
}: Props) {
  const [uploading, setUploading] = useState<"logo" | "image" | null>(null);
  const [drag, setDrag] = useState(false);
  const [stepsHost, setStepsHost] = useState<HTMLElement | null>(null);
  useEffect(() => setStepsHost(document.getElementById("studio-steps")), []);
  const at = STEPS.findIndex(([t]) => t === tab);
  const go = (i: number) => {
    const [t, , z] = STEPS[i];
    onTab(t);
    onZone?.(z);
  };

  const set = (patch: Partial<Personalization>, zone: Zone = "overview") => {
    onZone?.(zone);
    onChange({ ...p, ...patch, on: true });
  };
  const cover = (patch: Partial<Personalization["cover"]>) =>
    set({ cover: { ...p.cover, ...patch } }, "cover");
  const inner = (patch: Partial<Personalization["inner"]>) =>
    set({ inner: { ...p.inner, ...patch } }, "inner");
  const ribbon = (patch: Partial<Personalization["ribbon"]>) =>
    set({ ribbon: { ...p.ribbon, ...patch } }, "cover");
  const text = (patch: Partial<Personalization["inner"]>) =>
    inner({ ...patch, occasion: "custom" });

  async function upload(kind: "logo" | "image", file: File | undefined) {
    if (!file) return;
    onZone?.("cover");
    const local = URL.createObjectURL(file);
    const key = kind === "logo" ? "logoUrl" : "imageUrl";
    const base: Personalization = {
      ...p,
      on: true,
      cover: { ...p.cover, mode: kind, [key]: local },
      inner:
        kind === "logo" && p.inner.logo === "hedonia"
          ? { ...p.inner, logo: "client" }
          : p.inner,
    };
    onChange(base);
    setUploading(kind);
    const url = await uploadStudioAsset(file);
    setUploading(null);
    if (url) onChange({ ...base, cover: { ...base.cover, [key]: url } });
  }
  const onFile = (kind: "logo" | "image", e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    upload(kind, file);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    upload("logo", e.dataTransfer.files?.[0]);
  };

  function applyOccasion(id: string) {
    if (id === "custom") {
      inner({ occasion: "custom" });
      return;
    }
    const o = OCCASIONS.find((x) => x.id === id) as Occasion;
    const pal = o.paper ? PAPERS.find((x) => x.id === o.paper) : null;
    const ph = o.cover ? photoById(o.cover.photo) : null;
    set(
      {
        ...(pal
          ? { paper: pal.paper, ink: pal.ink, interior: pal.interior }
          : null),
        cover: ph
          ? {
              ...p.cover,
              mode: "image",
              imageUrl: ph.url,
              title: o.cover!.title,
            }
          : p.cover,
        inner: {
          ...p.inner,
          occasion: o.id,
          title: o.title,
          body: o.body,
          signature: o.signature ?? "",
          font: o.font,
          color: pal ? pal.ink : p.inner.color,
        },
      },
      "inner",
    );
  }

  const palette = PAPERS.find((s) => s.paper === p.paper && s.ink === p.ink);
  const selectedPhoto = photoByUrl(p.cover.imageUrl);
  const motifSrc = (url: string | null): MotifSrc => {
    const m = MOTIFS.find((x) => x.url === url);
    return url && m
      ? { url, tint: m.tint, paper: p.paper, ink: p.ink }
      : origin;
  };
  const inkAll = (c: string) =>
    set({ ink: c, inner: { ...p.inner, color: c } }, "cover");

  return (
    <aside className="pz">
      {stepsHost
        ? createPortal(
            <ol className="studio-steps__list">
              {STEPS.map(([t, label], i) => (
                <li key={t}>
                  <button
                    type="button"
                    aria-current={tab === t ? "step" : undefined}
                    className={`${tab === t ? "is-on" : ""}${i < at ? " is-done" : ""}`}
                    onClick={() => go(i)}
                  >
                    <span className="studio-steps__dot">
                      {i < at ? (
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="m4 8.5 2.5 2.5L12 5.5" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className="studio-steps__label">{label}</span>
                  </button>
                </li>
              ))}
            </ol>,
            stepsHost,
          )
        : null}
      <div className="pz__scroll" key={tab}>
        {tab === "logo" ? (
          <>
            <div className="pz__modes">
              {COVER_MODES.map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className={p.cover.mode === m ? "is-on" : ""}
                  onClick={() => cover({ mode: m })}
                >
                  <span className={`pz__mode-img is-${m}`}>
                    {m === "logo" ? (
                      <img
                        src={p.cover.logoUrl ?? "/images/hedonia-lockup.svg"}
                        alt=""
                      />
                    ) : m === "image" ? (
                      <img
                        src={
                          selectedPhoto?.thumb ??
                          p.cover.imageUrl ??
                          PHOTOS[0].thumb
                        }
                        alt=""
                      />
                    ) : (
                      <MotifThumb src={motifSrc(p.cover.motif ?? null)} />
                    )}
                  </span>
                  {label}
                </button>
              ))}
            </div>

            {p.cover.mode === "logo" ? (
              <>
                <label
                  className={`pz__logo-add${drag ? " is-drag" : ""}`}
                  title="PNG, SVG ou JPG"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={onDrop}
                >
                  <input
                    type="file"
                    accept="image/png,image/svg+xml,image/jpeg,image/webp"
                    aria-label="Importer un logo"
                    onChange={(e) => onFile("logo", e)}
                  />
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {uploading === "logo" ? (
                      <circle cx="12" cy="12" r="7" className="is-spin" />
                    ) : (
                      <path d="M12 5v14M5 12h14" />
                    )}
                  </svg>
                  Votre logo
                </label>
                <label className="pz__size">
                  <span>Taille</span>
                  <input
                    className="pz__range"
                    type="range"
                    min={0.15}
                    max={0.8}
                    step={0.01}
                    value={p.cover.logoScale}
                    aria-label="Taille du logo"
                    onChange={(e) =>
                      cover({ logoScale: Number(e.target.value) })
                    }
                  />
                  <output>{logoCm ?? "—"}</output>
                </label>
                {p.cover.logoUrl ? (
                  <label className="pz__switch">
                    <input
                      type="checkbox"
                      checked={p.cover.foil}
                      onChange={(e) => cover({ foil: e.target.checked })}
                    />
                    <span>Dorure à chaud</span>
                  </label>
                ) : null}
              </>
            ) : null}

            {p.cover.mode === "image" ? (
              <>
                <div className="pz__photos">
                  {PHOTOS.map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      title={ph.label}
                      aria-label={ph.label}
                      className={p.cover.imageUrl === ph.url ? "is-on" : ""}
                      onClick={() => cover({ imageUrl: ph.url })}
                    >
                      <img src={ph.thumb} alt="" loading="lazy" />
                    </button>
                  ))}
                  <label className="pz__photo-add" title="Importer une photo">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => onFile("image", e)}
                    />
                    {uploading === "image" ? "…" : "+"}
                  </label>
                </div>
                {selectedPhoto ? (
                  <p className="pz__credit">
                    {selectedPhoto.label} — {selectedPhoto.credit}
                  </p>
                ) : null}
              </>
            ) : null}

            {p.cover.mode === "catalogue" ? (
              <div className="pz__motifs">
                {MOTIFS.map((m) => {
                  const on = (p.cover.motif ?? null) === m.url;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={on ? "is-on" : ""}
                      aria-pressed={on}
                      onClick={() => cover({ motif: m.url })}
                    >
                      <span className="pz__mode-img">
                        <MotifThumb src={motifSrc(m.url)} />
                      </span>
                      {m.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <h3 className="pz__h">Titre</h3>
            <FontField
              value={p.cover.title}
              onText={(v) => cover({ title: v })}
              font={p.cover.titleFont ?? "cinzel"}
              onFont={(f) => cover({ titleFont: f })}
              placeholder="Titre de couverture"
              onFocus={() => onZone?.("cover")}
            />
            <InkRow value={p.ink} onPick={inkAll} label="Couleur du titre" />
          </>
        ) : null}

        {tab === "colors" ? (
          <>
            <ul className="pz__mats" role="listbox" aria-label="Palette">
              {PAPERS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={palette?.id === s.id}
                    className={palette?.id === s.id ? "is-on" : ""}
                    onClick={() =>
                      set({
                        paper: s.paper,
                        ink: s.ink,
                        interior: s.interior,
                        inner: { ...p.inner, color: s.ink },
                      })
                    }
                  >
                    <span
                      className="pz__ball"
                      style={{
                        background: `conic-gradient(from 200deg, ${s.paper} 0 62%, ${s.ink} 62% 80%, ${s.interior} 80%)`,
                      }}
                    />
                    <span className="pz__mat-name">{s.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <h3 className="pz__h">Sur mesure</h3>
            <div className="pz__colors">
              <label>
                <input
                  type="color"
                  value={p.paper}
                  onChange={(e) => set({ paper: e.target.value })}
                />
                Papier
              </label>
              <label>
                <input
                  type="color"
                  value={p.ink}
                  onChange={(e) =>
                    set({
                      ink: e.target.value,
                      inner: { ...p.inner, color: e.target.value },
                    })
                  }
                />
                Dorure
              </label>
              <label>
                <input
                  type="color"
                  value={p.interior}
                  onChange={(e) => set({ interior: e.target.value })}
                />
                Bac
              </label>
            </div>
          </>
        ) : null}

        {tab === "message" ? (
          <>
            <select
              className="pz__input"
              value={p.inner.occasion}
              aria-label="Occasion"
              onChange={(e) => applyOccasion(e.target.value)}
            >
              <option value="custom">Texte personnalisé</option>
              {OCCASION_GROUPS.map((g) => (
                <optgroup key={g} label={g}>
                  {OCCASIONS.filter((o) => o.group === g).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <FontField
              value={p.inner.title}
              onText={(v) => text({ title: v })}
              font={p.inner.font}
              onFont={(f) => inner({ font: f })}
              placeholder="Titre"
              onFocus={() => onZone?.("inner")}
            />
            <FontField
              value={p.inner.body}
              onText={(v) => text({ body: v })}
              font={p.inner.font}
              onFont={(f) => inner({ font: f })}
              placeholder="Votre message"
              onFocus={() => onZone?.("inner")}
              multiline
            />
            <input
              className="pz__input"
              placeholder="Signature"
              value={p.inner.signature}
              onFocus={() => onZone?.("inner")}
              onChange={(e) => text({ signature: e.target.value })}
            />
            <label className="pz__size">
              <span>Taille</span>
              <input
                className="pz__range"
                type="range"
                min={0.7}
                max={1.4}
                step={0.01}
                value={p.inner.scale ?? 1}
                aria-label="Taille du texte"
                onChange={(e) => inner({ scale: Number(e.target.value) })}
              />
              <output>{textMm ?? "—"}</output>
            </label>
            <InkRow
              value={p.inner.color}
              onPick={(c) => inner({ color: c })}
              label="Couleur du message"
            />
            <div className="pz__seg">
              {(
                [
                  ["hedonia", "Logo Hédonia"],
                  ["client", "Mon logo"],
                  ["none", "Sans logo"],
                ] as [Personalization["inner"]["logo"], string][]
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  disabled={v === "client" && !p.cover.logoUrl}
                  className={p.inner.logo === v ? "is-on" : ""}
                  onClick={() => inner({ logo: v })}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {tab === "finish" ? (
          <>
            <h3 className="pz__h">Dos</h3>
            <input
              className="pz__input"
              placeholder="Texte du dos"
              value={p.spine.text}
              onFocus={() => onZone?.("cover")}
              onChange={(e) =>
                set({ spine: { text: e.target.value } }, "cover")
              }
            />
            <h3 className="pz__h">Ruban</h3>
            <ul className="pz__mats" role="listbox" aria-label="Ruban">
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={!p.ribbon.on}
                  className={!p.ribbon.on ? "is-on" : ""}
                  onClick={() => ribbon({ on: false })}
                >
                  <span className="pz__ball is-none" />
                  <span className="pz__mat-name">Sans ruban</span>
                </button>
              </li>
              {RIBBONS.map((r) => {
                const on = p.ribbon.on && p.ribbon.color === r.color;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={on}
                      className={on ? "is-on" : ""}
                      onClick={() =>
                        ribbon({ on: true, color: r.color, ink: r.ink })
                      }
                    >
                      <span
                        className="pz__ball is-satin"
                        style={{ background: r.color }}
                      />
                      <span className="pz__mat-name">{r.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {p.ribbon.on ? (
              <input
                className="pz__input"
                placeholder="Texte du ruban"
                value={p.ribbon.text}
                onChange={(e) => ribbon({ text: e.target.value })}
              />
            ) : null}
          </>
        ) : null}

        {tab === "order" ? order : null}
      </div>

      <div className="pz__foot">
        {tab === "order" ? (
          orderFoot
        ) : (
          <>
            <button
              type="button"
              className="pz__save pz__prev"
              aria-label="Étape précédente"
              disabled={at === 0}
              onClick={() => go(at - 1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
            <button
              type="button"
              className="pz__finish"
              onClick={() => go(at + 1)}
            >
              {at === STEPS.length - 2 ? (
                "Récapitulatif"
              ) : (
                <>
                  Suivant <small>{STEPS[at + 1][1]}</small>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Acorn, type AcornProps } from "../mascot/Acorn";
import { SmoothAcorn } from "../mascot/smooth/SmoothAcorn";
import { ExportPanel, type ExportTarget, type MascotStyle } from "./ExportPanel";

const StyleContext = createContext<MascotStyle>("pixel");

/** Draws the pixel or the smooth mascot, whichever is picked at the top of the page. */
function Mascot(props: AcornProps) {
  const style = useContext(StyleContext);
  if (style === "pixel") return <Acorn {...props} />;
  const { frame, ...rest } = props;
  return <SmoothAcorn {...rest} time={frame === undefined ? undefined : frame / 10} fps={(props.size ?? 104) >= 156 ? 60 : 30} />;
}
import { ACORN_ACTIONS, ACORN_MOODS, type AcornAction, type AcornMood } from "../mascot/poses";
import {
  DEFAULT_LOOK,
  ALT_LOOK,
  ALT_SKIN_IDS,
  LOOK_COUNT,
  looksWith,
  lookId,
  PATTERN_IDS,
  PATTERNS,
  randomLooks,
  SHAPE_IDS,
  SHAPES,
  SKIN_IDS,
  SKINS,
  TOP_IDS,
  TOPS,
  type AcornLook,
} from "../mascot/looks";

/** A strip the acorn walks (or runs) along, turning round at each end. */
function Track({ look, action, mood, size, speed, height }: { look: AcornLook; action: AcornAction; mood: AcornMood; size: number; speed: number; height: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const max = Math.max(0, width - size);
  return (
    <div ref={box} className="relative w-full overflow-hidden" style={{ height }}>
      <div className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-current opacity-15" />
      {width > 0 && (
        <motion.div
          className="absolute bottom-2"
          initial={{ x: 0 }}
          animate={{ x: dir > 0 ? max : 0 }}
          transition={{ duration: max / speed, ease: "linear" }}
          onAnimationComplete={() => setDir((d) => (d > 0 ? -1 : 1))}
        >
          <Mascot look={look} mood={mood} action={action} size={size} interactive={false} facing={dir > 0 ? "right" : "left"} />
        </motion.div>
      )}
    </div>
  );
}

function Card({
  title,
  hint,
  children,
  dark,
  onPick,
  picked,
  small,
  onExport,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  dark: boolean;
  onPick?: () => void;
  picked?: boolean;
  small?: boolean;
  onExport?: () => void;
}) {
  const Tag = onPick ? "button" : "div";
  return (
    <div className="group relative h-full">
      <Tag
        onClick={onPick}
        className={`flex h-full w-full flex-col items-center gap-2 rounded-2xl border ${small ? "p-2" : "p-4"} ${
          dark ? "border-white/10 bg-white/[0.04]" : "border-black/10 bg-white"
        } ${picked ? "ring-2 ring-[#3e5aa2]" : ""} ${onPick ? "cursor-pointer hover:border-[#3e5aa2]/50" : ""}`}
      >
        <div className={`flex ${small ? "h-[100px]" : "h-[150px]"} w-full items-end justify-center overflow-hidden`}>{children}</div>
        <div className="text-center">
          <div className={`text-sm font-semibold ${dark ? "text-white" : "text-neutral-900"}`}>{title}</div>
          {hint && <div className={`text-xs ${dark ? "text-white/55" : "text-black/50"}`}>{hint}</div>}
        </div>
      </Tag>
      {onExport && (
        <button
          onClick={onExport}
          title="Download"
          aria-label={`Download ${title}`}
          className={`absolute right-2 top-2 rounded-md border px-1.5 py-0.5 text-xs opacity-0 transition group-hover:opacity-100 focus:opacity-100 ${
            dark ? "border-white/20 bg-neutral-900 text-white" : "border-black/15 bg-white text-neutral-900"
          }`}
        >
          {small ? "⤓" : "⤓ Download"}
        </button>
      )}
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold" style={{ color: "inherit" }}>{title}</h2>
      {note && <p className="mt-1 text-sm opacity-60">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const COMBOS: { mood: AcornMood; action: AcornAction; title: string }[] = [
  { mood: "sad", action: "walk", title: "Sad walk" },
  { mood: "excited", action: "dance", title: "Party time" },
  { mood: "sleepy", action: "float", title: "Dozing off" },
  { mood: "angry", action: "shake", title: "Nope" },
  { mood: "dizzy", action: "spin", title: "Too much spinning" },
  { mood: "confused", action: "lookAround", title: "Where am I?" },
  { mood: "thinking", action: "ponder", title: "Hmm..." },
  { mood: "working", action: "typing", title: "Hard at work" },
  { mood: "wink", action: "wave", title: "Hey there" },
  { mood: "surprised", action: "jump", title: "Whoa!" },
  { mood: "joy", action: "celebrate", title: "Tests passed" },
  { mood: "scared", action: "shiver", title: "Build failed" },
  { mood: "happy", action: "talk", title: "Explaining" },
  { mood: "happy", action: "nod", title: "Sounds good" },
  { mood: "excited", action: "run", title: "On it!" },
  { mood: "surprised", action: "peek", title: "Peekaboo" },
];

const SIZES = [26, 52, 78, 104, 156, 260];

function Chips<T extends string>({
  label,
  ids,
  value,
  name,
  onChange,
  dark,
}: {
  label: string;
  ids: T[];
  value: T;
  name: (id: T) => string;
  onChange: (id: T) => void;
  dark: boolean;
}) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide opacity-50">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {ids.map((id) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`rounded-full border px-2.5 py-1 text-xs ${
              id === value
                ? "border-[#3e5aa2] bg-[#3e5aa2] text-white"
                : dark
                  ? "border-white/15 hover:border-white/40"
                  : "border-black/15 bg-white hover:border-black/40"
            }`}
          >
            {name(id)}
          </button>
        ))}
      </div>
    </div>
  );
}

const PAGE = 48;

/** Demo page with every acorn variant. Shown at the root of the dev server. */
export function Gallery() {
  const [tab, setTab] = useState<"moves" | "looks" | "alt">("moves");
  const [look, setLook] = useState<AcornLook>(DEFAULT_LOOK);
  const [mood, setMood] = useState<AcornMood>("happy");
  const [previewAction, setPreviewAction] = useState<AcornAction>("wave");
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState(PAGE);
  const [dark, setDark] = useState(false);
  const [exporting, setExporting] = useState<ExportTarget | null>(null);
  const [style, setStyle] = useState<MascotStyle>(() => (localStorage.getItem("wiora-style") === "smooth" ? "smooth" : "pixel"));
  const pickStyle = (v: MascotStyle) => {
    setStyle(v);
    localStorage.setItem("wiora-style", v);
  };
  const exp = (title: string, l: AcornLook, m: AcornMood, action: AcornAction = "idle") => () => setExporting({ title, look: l, mood: m, action });
  const select = `rounded-lg border px-2 py-1.5 text-sm ${dark ? "border-white/15 bg-neutral-900" : "border-black/15 bg-white"}`;
  const set = (part: Partial<AcornLook>) => setLook((l) => ({ ...l, ...part }));
  const skinIds = tab === "alt" ? ALT_SKIN_IDS : SKIN_IDS;
  const home = tab === "alt" ? ALT_LOOK : DEFAULT_LOOK;
  const mix = randomLooks(seed, shown, skinIds);
  const openTab = (id: "moves" | "looks" | "alt") => {
    setTab(id);
    // Each looks tab has its own colours, so switch to one of them.
    const ids = id === "alt" ? ALT_SKIN_IDS : id === "looks" ? SKIN_IDS : null;
    if (ids && !ids.includes(look.skin)) set({ skin: ids[0]! });
  };
  const same = (a: AcornLook) => lookId(a) === lookId(look);

  return (
    <StyleContext.Provider value={style}>
    <div className={`min-h-screen ${dark ? "bg-[#1b1a18] text-neutral-100" : "bg-[#f6f4ef] text-neutral-900"}`}>
      <div className="mx-auto max-w-6xl px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: "inherit" }}>{style === "smooth" ? "The smooth mascot" : "The pixel mascot"}</h1>
            <p className="mt-1 text-sm opacity-60">
              {(LOOK_COUNT + looksWith(ALT_SKIN_IDS)).toLocaleString()} looks, {ACORN_MOODS.length} moods and {ACORN_ACTIONS.length} moves. Click a mascot to make it jump.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div role="radiogroup" aria-label="Style" className={`inline-flex rounded-xl border p-1 ${dark ? "border-white/10" : "border-black/10 bg-white"}`}>
              {(
                [
                  ["pixel", "Pixel"],
                  ["smooth", "Smooth"],
                ] as const
              ).map(([id, text]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={style === id}
                  onClick={() => pickStyle(id)}
                  className={`rounded-lg px-3 py-1 text-sm font-medium ${style === id ? "bg-[#3e5aa2] text-white" : "opacity-70 hover:opacity-100"}`}
                >
                  {text}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              Mood
              <select className={select} value={mood} onChange={(e) => setMood(e.target.value as AcornMood)}>
                {ACORN_MOODS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </label>
            <button className="rounded-lg bg-[#3e5aa2] px-3 py-1.5 font-medium text-white hover:bg-[#566ead]" onClick={exp("Current look", look, mood, "wave")}>
              Download
            </button>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
              Dark
            </label>
          </div>
        </header>

        <nav className={`mt-6 inline-flex rounded-xl border p-1 ${dark ? "border-white/10" : "border-black/10 bg-white"}`}>
          {(
            [
              ["moves", "Moves and moods"],
              ["looks", "Looks"],
              ["alt", "Alternative"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => openTab(id)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium ${tab === id ? "bg-[#3e5aa2] text-white" : "opacity-70 hover:opacity-100"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <span className="ml-3 text-xs opacity-50">
          Current look: <code>{lookId(look)}</code>
        </span>

        {tab === "moves" && (
          <>
            <Section title="Out for a walk" note="Walks to the end, turns round, walks back. Uses the look and mood you picked.">
              <div className={`rounded-2xl border p-4 ${dark ? "border-white/10 bg-white/[0.04]" : "border-black/10 bg-white"}`}>
                <Track look={look} action="walk" mood={mood} size={156} speed={70} height={160} />
                <Track look={look} action="run" mood="excited" size={104} speed={200} height={110} />
              </div>
            </Section>

            <Section title="Moves" note={`${ACORN_ACTIONS.length} moves, each with the "${mood}" mood.`}>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {ACORN_ACTIONS.map((a) => (
                  <Card key={a.id} title={a.label} hint={a.hint} dark={dark} onExport={exp(a.label, look, mood, a.id)}>
                    <Mascot look={look} mood={mood} action={a.id} size={156} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Moods" note={`${ACORN_MOODS.length} moods.`}>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {ACORN_MOODS.map((m) => (
                  <Card key={m.id} title={m.label} dark={dark} onExport={exp(m.label, look, m.id)}>
                    <Mascot look={look} mood={m.id} size={156} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Mood and move together" note="Ideas for where the app could use them.">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {COMBOS.map((c) => (
                  <Card key={c.title} title={c.title} hint={`${c.mood} + ${c.action}`} dark={dark} onExport={exp(c.title, look, c.mood, c.action)}>
                    <Mascot look={look} mood={c.mood} action={c.action} size={156} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Sizes" note="Multiples of 26, so every pixel stays square and sharp.">
              <div className="flex flex-wrap items-end gap-8">
                {SIZES.map((s) => (
                  <div key={s} className="flex flex-col items-center gap-2">
                    <Mascot look={look} mood={mood} size={s} interactive={s >= 78} />
                    <span className="text-xs opacity-60">{s}px</span>
                  </div>
                ))}
              </div>
            </Section>
          </>
        )}

        {(tab === "looks" || tab === "alt") && (
          <>
            <Section title={tab === "alt" ? "Warm acorn colours" : "Build a look"} note={tab === "alt" ? "The same shapes and toppers in warm acorn colours with no outline, like the first pixel acorn." : "Pick each part. Every mood and move works with every look."}>
              <div className={`grid gap-6 rounded-2xl border p-5 md:grid-cols-[300px_1fr] ${dark ? "border-white/10 bg-white/[0.04]" : "border-black/10 bg-white"}`}>
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-[240px] items-end">
                    <Mascot look={look} mood={mood} action={previewAction} size={260} />
                  </div>
                  <select className={select} value={previewAction} onChange={(e) => setPreviewAction(e.target.value as AcornAction)}>
                    {ACORN_ACTIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.label}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      className="rounded-lg bg-[#3e5aa2] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#566ead]"
                      onClick={() => setLook(randomLooks(Date.now() & 0xffffff, 1, skinIds)[0]!)}
                    >
                      Surprise me
                    </button>
                    <button className="rounded-lg border border-current/20 px-3 py-1.5 text-sm opacity-70 hover:opacity-100" onClick={() => setLook(home)}>
                      Reset
                    </button>
                    <button className="rounded-lg border border-current/20 px-3 py-1.5 text-sm opacity-70 hover:opacity-100" onClick={exp("Your look", look, mood, previewAction)}>
                      Download
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-4">
                  <Chips label="Shape" ids={SHAPE_IDS} value={look.shape} name={(id) => SHAPES[id].label} onChange={(shape) => set({ shape })} dark={dark} />
                  <Chips label="On top" ids={TOP_IDS} value={look.top} name={(id) => TOPS[id].label} onChange={(top) => set({ top })} dark={dark} />
                  <Chips label="Colours" ids={skinIds} value={look.skin} name={(id) => SKINS[id].label} onChange={(skin) => set({ skin })} dark={dark} />
                  <Chips label="Pattern" ids={PATTERN_IDS} value={look.pattern} name={(id) => PATTERNS[id].label} onChange={(pattern) => set({ pattern })} dark={dark} />
                </div>
              </div>
            </Section>

            <Section title="Shapes" note={`${SHAPE_IDS.length} shapes. Click one to use it.`}>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {SHAPE_IDS.map((id) => (
                  <Card key={id} small title={SHAPES[id].label} dark={dark} picked={look.shape === id} onPick={() => set({ shape: id })} onExport={exp(SHAPES[id].label, { ...look, shape: id }, mood)}>
                    <Mascot look={{ ...look, shape: id }} mood={mood} size={104} interactive={false} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="On top" note={`${TOP_IDS.length} toppers.`}>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {TOP_IDS.map((id) => (
                  <Card key={id} small title={TOPS[id].label} dark={dark} picked={look.top === id} onPick={() => set({ top: id })} onExport={exp(TOPS[id].label, { ...look, top: id }, mood)}>
                    <Mascot look={{ ...look, top: id }} mood={mood} size={104} interactive={false} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Colours" note={tab === "alt" ? `${skinIds.length} warm colour sets.` : `${skinIds.length} colour sets. Ink, Navy, Moss, Berry, Ember and Sky come from the app's own colours.`}>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {skinIds.map((id) => (
                  <Card key={id} small title={SKINS[id].label} dark={dark} picked={look.skin === id} onPick={() => set({ skin: id })} onExport={exp(SKINS[id].label, { ...look, skin: id }, mood)}>
                    <Mascot look={{ ...look, skin: id }} mood={mood} size={104} interactive={false} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Pattern" note={`${PATTERN_IDS.length} face patterns.`}>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {PATTERN_IDS.map((id) => (
                  <Card key={id} small title={PATTERNS[id].label} dark={dark} picked={look.pattern === id} onPick={() => set({ pattern: id })} onExport={exp(PATTERNS[id].label, { ...look, pattern: id }, mood)}>
                    <Mascot look={{ ...look, pattern: id }} mood={mood} size={104} interactive={false} />
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Random mix" note={`A few of the ${looksWith(skinIds).toLocaleString()} combinations. Click one to use it.`}>
              <div className="mb-3 flex gap-2">
                <button
                  className="rounded-lg bg-[#3e5aa2] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#566ead]"
                  onClick={() => {
                    setSeed((n) => n + 1);
                    setShown(PAGE);
                  }}
                >
                  Shuffle
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {mix.map((l, i) => (
                  <Card key={`${seed}-${i}`} small title={`${SHAPES[l.shape].label} ${TOPS[l.top].label.toLowerCase()}`} hint={SKINS[l.skin].label} dark={dark} picked={same(l)} onPick={() => setLook(l)} onExport={exp(`${SHAPES[l.shape].label} ${TOPS[l.top].label.toLowerCase()}`, l, mood)}>
                    <Mascot look={l} mood={mood} size={104} interactive={false} />
                  </Card>
                ))}
              </div>
              <button
                className={`mt-4 w-full rounded-xl border py-2 text-sm ${dark ? "border-white/15" : "border-black/15 bg-white"}`}
                onClick={() => setShown((n) => n + PAGE)}
              >
                Show {PAGE} more
              </button>
            </Section>
          </>
        )}
      </div>
      {exporting && <ExportPanel target={exporting} dark={dark} style={style} onClose={() => setExporting(null)} />}
    </div>
    </StyleContext.Provider>
  );
}

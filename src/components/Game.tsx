"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RunRequest, RunResponse } from "@/app/api/run/route";
import { diveName, diveNumber, hamiltonDate } from "@/lib/daily";
import type { RoundView, RunView, SummaryView } from "@/lib/run";
import { dive, diveMs } from "@/lib/motion";
import { diveSound, loadMuted, setMuted, sound, unlockSound } from "@/lib/sound";
import { shareText } from "@/lib/share";
import { clearSave, entryFor, loadHistory, loadSave, recordResult, storeSave, streak, type Entry, type History, type Save } from "@/lib/storage";
import { METRES_PER_POINT, ROUNDS, ROUND_MS, TIERS, tierById, type TierId } from "@/lib/tiers";
import { formatDepth, zoneAt } from "@/lib/zones";
import { burst } from "./Particles";
import { World } from "./World";

/** The server refused the saved run: it was signed with another key or uses a prompt that's gone. */
class UnusableRun extends Error {}

async function call(req: RunRequest): Promise<RunResponse> {
  const res = await fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) });
  if (res.status === 400) throw new UnusableRun();
  if (!res.ok) throw new Error(`Run request failed: ${res.status}`);
  return (await res.json()) as RunResponse;
}

/** Long enough to see a card leave. Matches the `leave` animation in globals.css. */
const LEAVE_MS = 240;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Phones only open the keyboard straight from a tap, and the next prompt's box doesn't exist yet at that point.
 * Focusing this hidden box opens it, and the real one takes over when it appears.
 */
const openKeyboard = () => { if (matchMedia("(pointer: coarse)").matches) document.getElementById("keyboard")?.focus({ preventScroll: true }); };

const useDepth = () => useSyncExternalStore(dive.watch, dive.shown, () => 0);
const Depth = () => <>{formatDepth(useDepth())}</>;
/** Remounting on each new zone replays its entrance. */
const Zone = () => {
  const name = zoneAt(useDepth());
  return <span key={name} className="slide">{name}</span>;
};

const SPARKS: Record<TierId, [string[], number]> = {
  frosh: [["#ffe07a"], 6], keen: [["#ffb066"], 9], upper: [["#ff9a94", "#fff"], 16], super: [["#d8b4fe", "#fff"], 28],
  tunnel: [["#fdbf57", "#d7b594", "#fff"], 48], gem: [["#8be3ff", "#fdbf57", "#fff", "#ff5fa8"], 110],
};

/** `epoch` is launch day, or null while the game is in test mode. */
export function Game({ epoch }: { epoch: string | null }) {
  const [view, setView] = useState<RunView | null>(null);
  const [save, setSave] = useState<Save | null>(null);
  const [history, setHistory] = useState<History>({});
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quiet, setQuiet] = useState(false);
  /** Date of the dive on screen in this tab. */
  const playing = useRef("");
  const opened = useRef(false);

  useEffect(() => dive.on(diveSound), []);

  /** Worked out each time, because a tab can stay open past launch. */
  const now = useCallback(() => {
    const today = hamiltonDate(Date.now());
    return { today, test: diveNumber(today, epoch) === 0 };
  }, [epoch]);

  const send = useCallback(async (req: RunRequest): Promise<RunResponse | null> => {
    setBusy(true);
    setError("");
    try {
      // Another tab may have moved this dive on. Its save wins, or an old tab could replay a round.
      const latest = req.action === "guess" || req.action === "next" ? loadSave() : null;
      const moved = latest && latest.date === playing.current && "token" in req && latest.token !== req.token;
      const res = await call(moved ? { action: "view", token: latest.token } : req);
      playing.current = res.view.date;
      const test = res.view.n === 0;
      const next = { token: res.token, date: res.view.date, done: res.view.done, test };
      storeSave(next);
      setSave(next);
      if (res.view.done) setHistory(recordResult(res.view.date, res.view.points, test));
      setView(res.view);
      return res;
    } catch (e) {
      if (e instanceof UnusableRun) {
        clearSave();
        setSave(null);
        setView(null);
        const { today, test } = now();
        const played = entryFor(null, loadHistory(test), today, test).kind === "played";
        setError(played ? "Today's results can't be opened any more, but your score is saved." : "That dive can't be continued. Start a new one.");
      } else setError("Couldn't reach the server. Check your connection and try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }, [now]);

  /** Reads storage again first: this tab may have been open since before a dive in another one. */
  const open = async () => {
    const { today, test } = now();
    const [saved, past] = [loadSave(), loadHistory(test)];
    setSave(saved);
    setHistory(past);
    const entry = entryFor(saved, past, today, test);
    if (entry.kind === "played") setView(null);
    else await send(entry.kind === "resume" ? { action: "view", token: entry.save.token } : { action: "start" });
  };

  // A refresh goes straight back to the same prompt or the results. Showing the home page looked like a lost dive.
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    setQuiet(loadMuted());
    const { today, test } = now();
    const [saved, past] = [loadSave(), loadHistory(test)];
    setSave(saved);
    setHistory(past);
    const entry = entryFor(saved, past, today, test);
    if (entry.kind !== "resume" || entry.save.date !== today) return setReady(true);
    void send({ action: "view", token: entry.save.token }).then((res) => {
      if (res) dive.jump(res.view.points * METRES_PER_POINT);
      setReady(true);
    });
  }, [send, now]);

  const depth = (view?.points ?? 0) * METRES_PER_POINT;
  useEffect(() => { if (ready) dive.to(depth); }, [depth, ready]);
  const pick = view && !view.done ? view.current : null;
  const { today, test } = now();
  return (
    <>
      <World diving={view !== null && !view.done} gain={pick && view && !view.done ? { id: `${view.n}-${view.round}`, text: `+${formatDepth(pick.points * METRES_PER_POINT)}`, size: pick.points / 100, ms: diveMs(pick.points * METRES_PER_POINT) } : null} />
      <main className={view ? (view.done ? "screen summary" : "screen round") : "screen home"}>
        {!view && (ready || !save) && <Home ready={ready} busy={busy} entry={entryFor(save, history, today, test)} history={history} onOpen={open} />}
        {view && !view.done && <Round key={view.round} view={view} token={save!.token} busy={busy} send={send} />}
        {view?.done && <Summary view={view} history={history} onToday={() => void open()} />}
        {error && <p className="error" role="alert">{error}</p>}
      </main>
      <input id="keyboard" tabIndex={-1} aria-hidden="true" autoComplete="off" />
      <button className="mute" aria-pressed={!quiet} aria-label="Sound" title={quiet ? "Sound is off" : "Sound is on"} onClick={() => { unlockSound(); setMuted(!quiet); setQuiet(!quiet); if (quiet) sound.close(); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />{quiet ? <path d="m16 9 6 6m0-6-6 6" /> : <path d="M16 8.500q3 3.500 0 7M19 6q5 6 0 12" />}</svg>
      </button>
    </>
  );
}

function Home({ ready, busy, entry, history, onOpen }: { ready: boolean; busy: boolean; entry: Entry; history: History; onOpen: () => Promise<unknown> }) {
  const days = ready ? streak(history, hamiltonDate(Date.now())) : 0;
  const [leaving, setLeaving] = useState(false);
  const open = async () => {
    unlockSound();
    sound.next();
    if (entry.kind === "start") openKeyboard();
    setLeaving(true);
    await wait(LEAVE_MS);
    await onOpen();
    setLeaving(false); // still here only if the request failed
  };
  return (
    <div className={leaving ? "leaving" : ""}>
      <h1 aria-label="Macrillion">{[..."Macrillion"].map((c, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{c}</span>)}</h1>
      <p className="lede">Seven McMaster prompts a day. The rarer your answer, the deeper you sink.</p>
      {entry.kind === "played"
        ? <p className="lede">You reached {formatDepth(entry.points * METRES_PER_POINT)} today. Next dive at midnight, Hamilton time.</p>
        : <button className="go" onClick={open} disabled={!ready || busy || leaving}>{entry.kind === "start" ? "Dive in" : entry.save.done ? "See today's results" : "Resume your dive"}</button>}
      {days > 1 && <p className="streak">{days}-day streak</p>}
      <details className="how">
        <summary>How to play</summary>
        <p>You get 25 seconds to name one thing that fits the prompt. If it&apos;s not on our list, keep guessing.</p>
        <TierList />
        <p>Seven perfect answers take you 7,000 m down, to the reactor core.</p>
      </details>
      <p className="fine">Made by students. Not affiliated with McMaster University or Krillion.</p>
    </div>
  );
}

const TierList = () => (
  <ul className="tiers">{TIERS.map((t) => <li key={t.id}><span className={`chip ${t.id}`}>{t.name}</span><b>{formatDepth(t.points * METRES_PER_POINT)}</b></li>)}</ul>
);

type Send = (req: RunRequest) => Promise<RunResponse | null>;

function Round({ view, token, busy, send }: { view: RoundView; token: string; busy: boolean; send: Send }) {
  const [text, setText] = useState("");
  const [left, setLeft] = useState(view.remainingMs);
  const [missed, setMissed] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [close, setClose] = useState<{ typed: string; name: string } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [expired, setExpired] = useState(view.remainingMs === 0);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const deadline = useRef(0);
  const lockedAt = useRef(0);
  const gone = useRef(false);

  const locked = view.current !== null || expired;
  const last = view.round === ROUNDS - 1;

  const submit = async (value: string) => {
    const res = await send({ action: "guess", token, text: value });
    if (!res) return;
    setClose(res.result === "close" ? { typed: value, name: res.suggestion! } : null);
    if (res.result === "close") {
      setMissed(null);
      sound.close();
      return;
    }
    if (res.result === "hit" && !res.view.done && res.view.current) {
      const { tier } = res.view.current;
      sound.hit(tier);
      burst(...SPARKS[tier], tier === "gem" ? 1.5 : 1);
    }
    if (res.result === "miss") {
      sound.miss();
      setMissed(value);
      setMisses((m) => m + 1);
      setText("");
      input.current?.focus();
    }
    if (res.result === "late") setExpired(true);
    lockedAt.current = performance.now();
  };
  const atZero = useRef<() => void>(() => {});
  atZero.current = async () => {
    // Whatever is typed when the clock runs out still counts: the server allows a short grace period.
    if (gone.current) return;
    // A "did you mean" doesn't count: only the player can say yes to it, and "Manet" isn't "Monet".
    if (text.trim() && !busy && close?.typed !== text) await submit(text);
    else sound.timeUp();
    lockedAt.current = performance.now();
    setExpired(true);
  };

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
    deadline.current = performance.now() + view.remainingMs;
    // Only the starting value matters: later responses for this round must not restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (locked) return;
    const id = setInterval(() => {
      const ms = Math.max(0, deadline.current - performance.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(id);
        atZero.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [locked]);

  // Once a round is settled, leave the text box so phone keyboards close. On a computer, Enter still works from the button.
  useEffect(() => {
    if (!locked || busy || leaving) return;
    input.current?.blur();
    button.current?.focus({ preventScroll: true });
  }, [locked, busy, leaving]);

  /** Sends the card off first. The server starts the next clock only when it's asked, so this costs no time. */
  async function leave() {
    if (gone.current) return;
    gone.current = true;
    setLeaving(true);
    sound.next();
    if (!last) openKeyboard();
    await wait(LEAVE_MS);
    if (await send({ action: "next", token })) return;
    gone.current = false;
    setLeaving(false);
    if (!locked) input.current?.focus({ preventScroll: true });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    unlockSound();
    if (busy || leaving) return;
    // Enter twice on the same text accepts the suggestion.
    if (!locked) return void (text.trim() && submit(close?.typed === text ? close.name : text));
    // Ignore a double-tapped Enter so nobody skips past their own result.
    if (performance.now() - lockedAt.current > 500) void leave();
  }

  const seconds = Math.ceil(left / 1000);
  const low = seconds <= 5;
  useEffect(() => {
    if (!locked && low && seconds > 0) sound.tick();
  }, [locked, low, seconds]);
  const pick = view.current;
  return (
    <>
      <header className="hud">
        <span>{view.round + 1} of {ROUNDS}</span>
        <span className="zone"><Zone /></span>
        <span className="depth"><Depth /></span>
        <span className="pips" aria-hidden="true">{Array.from({ length: ROUNDS }, (_, i) => <i key={i} className={i < view.round ? "done" : i === view.round ? "now" : ""} />)}</span>
      </header>
      <section className={`sign card ${leaving ? "leaving" : ""} ${pick ? `got ${pick.tier}-glow` : ""} ${low && !locked ? "hurry" : ""}`}>
        <div className="bar" aria-hidden="true"><i className={seconds <= 5 ? "low" : ""} style={{ transform: `scaleX(${pick ? 0 : left / ROUND_MS})` }} /></div>
        <h2>{view.text.split(" ").map((w, i) => <span key={i} className="word" style={{ "--i": i } as React.CSSProperties}>{w} </span>)}</h2>
        {view.note && <p className="note">{view.note}</p>}
        <form onSubmit={onSubmit}>
          <label className="sr" htmlFor="answer">Your answer</label>
          <input
            id="answer" ref={input} value={pick ? pick.name : text} onChange={(e) => setText(e.target.value)} readOnly={locked}
            maxLength={80} placeholder={expired && !pick ? "Time's up" : "Type an answer"} enterKeyHint={locked ? "next" : "go"}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          />
          <button ref={button} className="go" disabled={busy || leaving}>{locked ? (last ? "Results" : "Next") : "Dive"}</button>
        </form>
        <div className="status" aria-live="polite">
          {pick ? (
            <p className="hit"><span className={`chip ${pick.tier}`}>{pick.name && tierById(pick.tier).name}</span> +{formatDepth(pick.points * METRES_PER_POINT)}. {tierById(pick.tier).blurb}</p>
          ) : expired ? (
            <p>Time&apos;s up. No depth this round.</p>
          ) : close ? (
            <p className="ask">Did you mean <button type="button" disabled={busy} onClick={() => void submit(close.name)}>{close.name}</button>?</p>
          ) : missed ? (
            <p key={misses} className="miss">&ldquo;{missed}&rdquo; isn&apos;t on our list. Keep guessing.</p>
          ) : null}
        </div>
        {!locked && <div className="under"><span className={seconds <= 5 ? "clock low" : "clock"}>{seconds}s</span><button className="link" disabled={busy || leaving} onClick={() => void leave()}>Skip prompt</button></div>}
      </section>
    </>
  );
}

function Summary({ view, history, onToday }: { view: SummaryView; history: History; onToday: () => void }) {
  const [copied, setCopied] = useState("");
  const depth = view.points * METRES_PER_POINT;
  const scores = Object.values(history);
  const days = streak(history, view.date);

  async function share() {
    const text = shareText(view, location.origin);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied("Copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setCopied("Couldn't copy. Select and copy the squares instead.");
    }
  }

  return (
    <>
      <section className="sign total">
        <p className="note">Macrillion {diveName(view.n)}</p>
        <h1><Depth /></h1>
        <p className="reached">You reached: {zoneAt(depth)}</p>
        <p className="squares" aria-label={`${view.rounds.filter((r) => r.pick).length} of ${ROUNDS} answered`}>{view.rounds.map((r, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{r.pick ? tierById(r.pick.tier).emoji : "⬛"}</span>)}</p>
        <button className="go" onClick={share}>Share your dive</button>
        <p className="status" aria-live="polite">{copied}</p>
        <dl><div><dt>Played</dt><dd>{scores.length}</dd></div><div><dt>Best</dt><dd>{formatDepth(Math.max(0, ...scores) * METRES_PER_POINT)}</dd></div><div><dt>Streak</dt><dd>{days}</dd></div></dl>
        {view.date === hamiltonDate(Date.now()) ? <p className="note">Next dive at midnight, Hamilton time.</p> : <button className="link" onClick={onToday}>Play today&apos;s dive</button>}
      </section>
      <ol className="answers">
        {view.rounds.map((r, i) => (
          <li key={r.text} style={{ "--i": i } as React.CSSProperties}>
            <h2>{r.text}</h2>
            <p>{r.pick ? <><span className={`chip ${r.pick.tier}`}>{tierById(r.pick.tier).name}</span> <b>{r.pick.name}</b> +{formatDepth(r.pick.points * METRES_PER_POINT)}</> : "No answer"}</p>
            <details>
              <summary>What else counted</summary>
              <dl>{r.reveal.map((t) => <div key={t.tier}><dt><span className={`chip ${t.tier}`}>{tierById(t.tier).name}</span></dt><dd>{t.examples.join(", ")}{t.count > t.examples.length && ` and ${t.count - t.examples.length} more`}</dd></div>)}</dl>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}

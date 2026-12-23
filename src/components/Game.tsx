"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RunRequest, RunResponse } from "@/app/api/run/route";
import { hamiltonDate } from "@/lib/daily";
import type { RoundView, RunView, SummaryView } from "@/lib/run";
import { shareText } from "@/lib/share";
import { clearSave, loadHistory, loadSave, recordResult, storeSave, streak, type History, type Save } from "@/lib/storage";
import { METRES_PER_POINT, ROUNDS, ROUND_MS, TIERS, tierById } from "@/lib/tiers";
import { formatDepth, zoneAt } from "@/lib/zones";
import { World } from "./World";

/** The server refused the saved run: it was signed with another key or uses a prompt that's gone. */
class UnusableRun extends Error {}

async function call(req: RunRequest): Promise<RunResponse> {
  const res = await fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) });
  if (res.status === 400) throw new UnusableRun();
  if (!res.ok) throw new Error(`Run request failed: ${res.status}`);
  return (await res.json()) as RunResponse;
}

export function Game() {
  const [view, setView] = useState<RunView | null>(null);
  const [save, setSave] = useState<Save | null>(null);
  const [history, setHistory] = useState<History>({});
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = loadSave();
    // A finished dive only counts for its own day; an unfinished one can be resumed after midnight.
    if (saved && (!saved.done || saved.date === hamiltonDate(Date.now()))) setSave(saved);
    setHistory(loadHistory());
    setReady(true);
  }, []);

  const send = useCallback(async (req: RunRequest): Promise<RunResponse | null> => {
    setBusy(true);
    setError("");
    try {
      const res = await call(req);
      const next = { token: res.token, date: res.view.date, done: res.view.done };
      storeSave(next);
      setSave(next);
      if (res.view.done) setHistory(recordResult(res.view.date, res.view.points));
      setView(res.view);
      return res;
    } catch (e) {
      if (e instanceof UnusableRun) {
        clearSave();
        setSave(null);
        setView(null);
        setError("That dive can't be continued. Start a new one.");
      } else setError("Couldn't reach the server. Check your connection and try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const start = () => void send({ action: "start" });
  const open = () => (save ? void send({ action: "view", token: save.token }) : start());

  const depth = (view?.points ?? 0) * METRES_PER_POINT;
  return (
    <>
      <World depth={depth} diving={view !== null && !view.done} />
      <main className={view ? (view.done ? "screen summary" : "screen round") : "screen home"}>
        {!view && <Home ready={ready} busy={busy} save={save} history={history} onOpen={open} />}
        {view && !view.done && <Round key={view.round} view={view} token={save!.token} busy={busy} send={send} />}
        {view?.done && <Summary view={view} history={history} onToday={start} />}
        {error && <p className="error" role="alert">{error}</p>}
      </main>
    </>
  );
}

function Home({ ready, busy, save, history, onOpen }: { ready: boolean; busy: boolean; save: Save | null; history: History; onOpen: () => void }) {
  const days = ready ? streak(history, hamiltonDate(Date.now())) : 0;
  return (
    <>
      <h1>Macrillion</h1>
      <p className="lede">Seven McMaster prompts a day. The rarer your answer, the deeper you sink.</p>
      <button className="go" onClick={onOpen} disabled={!ready || busy}>{!save ? "Dive in" : save.done ? "See today's results" : "Resume your dive"}</button>
      {days > 1 && <p className="streak">{days}-day streak</p>}
      <details className="how">
        <summary>How to play</summary>
        <p>You get 25 seconds to name one thing that fits the prompt. If it&apos;s not on our list, keep guessing.</p>
        <TierList />
        <p>Seven perfect answers take you 7,000 m down, to the reactor core.</p>
      </details>
      <p className="fine">Made by students. Not affiliated with McMaster University or Krillion.</p>
    </>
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
  const [expired, setExpired] = useState(view.remainingMs === 0);
  const input = useRef<HTMLInputElement>(null);
  const deadline = useRef(0);
  const lockedAt = useRef(0);

  const locked = view.current !== null || expired;
  const last = view.round === ROUNDS - 1;

  const submit = async (value: string) => {
    const res = await send({ action: "guess", token, text: value });
    if (!res) return;
    if (res.result === "miss") {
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
    if (text.trim() && !busy) await submit(text);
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

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!locked) return void (text.trim() && submit(text));
    // Ignore a double-tapped Enter so nobody skips past their own result.
    if (performance.now() - lockedAt.current > 500) void send({ action: "next", token });
  }

  const seconds = Math.ceil(left / 1000);
  const pick = view.current;
  return (
    <>
      <header className="hud">
        <span>{view.round + 1} of {ROUNDS}</span>
        <span className="zone">{zoneAt(view.points * METRES_PER_POINT)}</span>
        <span className="depth">{formatDepth(view.points * METRES_PER_POINT)}</span>
      </header>
      <section className="sign">
        <div className="bar" aria-hidden="true"><i className={seconds <= 5 ? "low" : ""} style={{ transform: `scaleX(${pick ? 0 : left / ROUND_MS})` }} /></div>
        <h2>{view.text}</h2>
        {view.note && <p className="note">{view.note}</p>}
        <form onSubmit={onSubmit}>
          <label className="sr" htmlFor="answer">Your answer</label>
          <input
            id="answer" ref={input} value={pick ? pick.name : text} onChange={(e) => setText(e.target.value)} readOnly={locked}
            maxLength={80} placeholder={expired && !pick ? "Time's up" : "Type an answer"} enterKeyHint={locked ? "next" : "go"}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          />
          <button className="go" disabled={busy}>{locked ? (last ? "Results" : "Next") : "Dive"}</button>
        </form>
        <div className="status" aria-live="polite">
          {pick ? (
            <p className="hit"><span className={`chip ${pick.tier}`}>{pick.name && tierById(pick.tier).name}</span> +{formatDepth(pick.points * METRES_PER_POINT)}. {tierById(pick.tier).blurb}</p>
          ) : expired ? (
            <p>Time&apos;s up. No depth this round.</p>
          ) : missed ? (
            <p key={misses} className="miss">&ldquo;{missed}&rdquo; isn&apos;t on our list. Keep guessing.</p>
          ) : null}
        </div>
        {!locked && <div className="under"><span className={seconds <= 5 ? "clock low" : "clock"}>{seconds}s</span><button className="link" disabled={busy} onClick={() => void send({ action: "next", token })}>Skip prompt</button></div>}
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
        <p className="note">Macrillion #{view.n}</p>
        <h1>{formatDepth(depth)}</h1>
        <p className="reached">You reached: {zoneAt(depth)}</p>
        <p className="squares" aria-label={`${view.rounds.filter((r) => r.pick).length} of ${ROUNDS} answered`}>{view.rounds.map((r) => (r.pick ? tierById(r.pick.tier).emoji : "⬛")).join("")}</p>
        <button className="go" onClick={share}>Share your dive</button>
        <p className="status" aria-live="polite">{copied}</p>
        <dl><div><dt>Played</dt><dd>{scores.length}</dd></div><div><dt>Best</dt><dd>{formatDepth(Math.max(0, ...scores) * METRES_PER_POINT)}</dd></div><div><dt>Streak</dt><dd>{days}</dd></div></dl>
        {view.date === hamiltonDate(Date.now()) ? <p className="note">Next dive at midnight, Hamilton time.</p> : <button className="link" onClick={onToday}>Play today&apos;s dive</button>}
      </section>
      <ol className="answers">
        {view.rounds.map((r) => (
          <li key={r.text}>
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

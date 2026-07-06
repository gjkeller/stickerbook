"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCeremonySound } from "./useCeremonySound";

/**
 * The real sticker-capture flow (docs/prescriptive/ux-principles.md).
 *
 * Beats, driven by REAL pipeline events (GET /api/capture/[id] polling):
 *   permission -> live viewfinder -> shutter -> freeze frame -> upload
 *   -> detection (trace outlines) -> peel each cutout into the tray
 *   -> triage swipe-through (real AI names, inline edit) -> add to library.
 *
 * Choreography values ported from prototypes/capture.html.
 */

type Phase = "intro" | "live" | "captured" | "triage" | "done";

interface Sticker {
  index: number;
  name: string;
  confidence: number;
  state: "detected" | "cut" | "done" | "failed";
  cutoutUrl: string | null;
  position: { x: number; y: number; width: number; height: number; rotation: number } | null;
  provider: string | null;
}

interface BatchStatus {
  id: string;
  status: "uploaded" | "detecting" | "cutting" | "done" | "failed";
  error: string | null;
  sourceDims: { w: number; h: number } | null;
  stickers: Sticker[];
}

const IN_APP_BROWSER = /(FBAN|FBAV|Instagram|Line|Twitter|TikTok)/i;

export default function CaptureFlow() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [camError, setCamError] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // captured photo + pipeline
  const [frozen, setFrozen] = useState<string | null>(null);
  const [frozenDims, setFrozenDims] = useState<{ w: number; h: number } | null>(null);
  const [batch, setBatch] = useState<BatchStatus | null>(null);
  const [tray, setTray] = useState<Sticker[]>([]); // stickers peeled into the tray
  const peeledRef = useRef<Set<number>>(new Set());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sound = useCeremonySound();

  useEffect(() => {
    setInApp(IN_APP_BROWSER.test(navigator.userAgent));
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (pollRef.current) clearInterval(pollRef.current);
  };

  // --- camera ---------------------------------------------------------------
  const startCamera = useCallback(async () => {
    setCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setPhase("live");
    } catch (err) {
      setCamError(String((err as Error).name || err));
    }
  }, []);

  // --- capture --------------------------------------------------------------
  const uploadAndRun = useCallback(
    async (dataUrl: string) => {
      const res = await fetch("/api/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setBatch({ id: "", status: "failed", error: j.error ?? "upload_failed", sourceDims: null, stickers: [] });
        return;
      }
      const { id } = await res.json();
      startPolling(id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const startPolling = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const r = await fetch(`/api/capture/${id}`, { cache: "no-store" });
      if (!r.ok) return;
      const b: BatchStatus = await r.json();
      setBatch(b);

      // Peel each newly-done sticker into the tray (real cutout arrived).
      for (const s of b.stickers) {
        if (s.state === "done" && s.cutoutUrl && !peeledRef.current.has(s.index)) {
          peeledRef.current.add(s.index);
          setTray((prev) => [...prev, s]);
          sound.tick();
        }
      }

      if (b.status === "done" || b.status === "failed") {
        if (pollRef.current) clearInterval(pollRef.current);
      }
    }, 1200);
  };

  const snap = useCallback(() => {
    const video = videoRef.current;
    if (!video || phase !== "live") return;
    sound.shutter();
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 960;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setFrozen(dataUrl);
    setFrozenDims({ w, h });
    setPhase("captured");
    peeledRef.current = new Set();
    setTray([]);
    stopStream();
    void uploadAndRun(dataUrl);
  }, [phase, sound, uploadAndRun]);

  const onFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          setFrozen(dataUrl);
          setFrozenDims({ w: img.naturalWidth, h: img.naturalHeight });
          setPhase("captured");
          peeledRef.current = new Set();
          setTray([]);
          stopStream();
          void uploadAndRun(dataUrl);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [uploadAndRun],
  );

  const reset = () => {
    setPhase("intro");
    setFrozen(null);
    setBatch(null);
    setTray([]);
    peeledRef.current = new Set();
  };

  // --- render ---------------------------------------------------------------
  return (
    <main className="theater">
      {phase === "intro" && (
        <Intro
          inApp={inApp}
          camError={camError}
          onStart={startCamera}
          onPickFile={() => fileRef.current?.click()}
        />
      )}

      {phase === "live" && (
        <Viewfinder videoRef={videoRef} onShutter={snap} onPickFile={() => fileRef.current?.click()} />
      )}

      {(phase === "captured" || phase === "triage") && frozen && (
        <Ceremony
          frozen={frozen}
          frozenDims={frozenDims}
          batch={batch}
          tray={tray}
          onTriage={() => setPhase("triage")}
          triageActive={phase === "triage"}
          onDone={() => setPhase("done")}
          sound={sound}
        />
      )}

      {phase === "done" && (
        <DoneScreen tray={tray} onAgain={reset} sound={sound} />
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
      />
      <FlowStyles />
    </main>
  );
}

// ===========================================================================
// Intro / permission pre-interstitial
// ===========================================================================
function Intro({
  inApp,
  camError,
  onStart,
  onPickFile,
}: {
  inApp: boolean;
  camError: string | null;
  onStart: () => void;
  onPickFile: () => void;
}) {
  return (
    <div className="intro">
      <span className="badge">
        <span className="badge-dot" /> point &amp; peel
      </span>
      <h1 className="intro-h1">point it at your lid.</h1>
      <p className="intro-p">
        we detect every die-cut sticker, cut it out clean, and read its name. real inference — no fakes.
      </p>

      {inApp ? (
        <div className="warn">
          you&apos;re in an in-app browser. open this page in <b>safari</b> or <b>chrome</b> for the camera, or upload a photo below.
        </div>
      ) : null}

      {camError ? (
        <div className="warn">
          camera blocked ({camError.toLowerCase()}). check permissions, or upload a photo instead.
        </div>
      ) : null}

      <div className="intro-actions">
        {!inApp && (
          <button className="pill pill-red pill-big" onClick={onStart}>
            open camera
          </button>
        )}
        <button className="pill pill-ghost" onClick={onPickFile}>
          upload a photo
        </button>
      </div>
      <span className="scrawl">↖ takes ~8 seconds!</span>
    </div>
  );
}

// ===========================================================================
// Live viewfinder
// ===========================================================================
function Viewfinder({
  videoRef,
  onShutter,
  onPickFile,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onShutter: () => void;
  onPickFile: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <div className="vf">
      <video ref={videoRef} playsInline muted autoPlay className="vf-video" />
      <div className="vf-scrim" />
      <div className="vf-frame">
        <span className="c c1" />
        <span className="c c2" />
        <span className="c c3" />
        <span className="c c4" />
        <div className="shimmer" />
      </div>
      <div className="chip-row">
        <span className="spot-chip">
          <span className="pulse" /> line up your stickers
        </span>
      </div>

      <button className="vf-upload pill pill-ghost-dark" onClick={onPickFile}>
        upload instead
      </button>

      <div className={`shutter-wrap ${pressed ? "pressed" : ""}`}>
        <button
          className="shutter-btn"
          aria-label="take photo"
          onPointerDown={() => {
            setPressed(true);
            onShutter();
          }}
          onPointerUp={() => setPressed(false)}
          onPointerCancel={() => setPressed(false)}
        />
        {/* iOS haptic tick: invisible native switch over the tap target (D13). */}
        <input
          type="checkbox"
          // @ts-expect-error non-standard iOS attribute for the system haptic tick
          switch=""
          className="haptic-switch"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
    </div>
  );
}

// ===========================================================================
// Ceremony: freeze frame -> trace outlines -> peel into tray -> triage
// ===========================================================================
function Ceremony({
  frozen,
  frozenDims,
  batch,
  tray,
  onTriage,
  triageActive,
  onDone,
  sound,
}: {
  frozen: string;
  frozenDims: { w: number; h: number } | null;
  batch: BatchStatus | null;
  tray: Sticker[];
  onTriage: () => void;
  triageActive: boolean;
  onDone: () => void;
  sound: ReturnType<typeof useCeremonySound>;
}) {
  const status = batch?.status ?? "uploaded";
  const detected = batch?.stickers ?? [];
  const allDone = status === "done";
  const failed = status === "failed";

  // Once cutting is finished and we have tray items, offer triage.
  const canTriage = allDone && tray.length > 0;

  const statusLabel =
    failed
      ? batch?.error === "no_stickers_detected"
        ? "no stickers found — try again"
        : "something went wrong"
      : status === "uploaded"
      ? "freezing frame…"
      : status === "detecting"
      ? "finding die-cut stickers…"
      : status === "cutting"
      ? `peeling ${tray.length}/${detected.length}…`
      : tray.length > 0
      ? `${tray.length} peeled`
      : "no stickers found";

  if (triageActive) {
    return <Triage tray={tray} onDone={onDone} sound={sound} />;
  }

  return (
    <div className="ceremony">
      <div className="freeze-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={frozen} alt="captured" className="freeze-img" />
        {/* Traced outlines per detected sticker, using its (rough) box hint. */}
        {frozenDims &&
          detected.map((s) => {
            const p = s.position;
            if (!p) return null;
            const peeled = tray.some((t) => t.index === s.index);
            return (
              <div
                key={s.index}
                className={`region ${peeled ? "peeled" : "traced"}`}
                style={{
                  left: `${(p.x - p.width / 2) * 100}%`,
                  top: `${(p.y - p.height / 2) * 100}%`,
                  width: `${p.width * 100}%`,
                  height: `${p.height * 100}%`,
                }}
              >
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <rect className="trace" x="3" y="3" width="94" height="94" rx="10" pathLength={100} />
                </svg>
                <span className="badge-n">{s.index + 1}</span>
              </div>
            );
          })}
      </div>

      <div className="ceremony-bar">
        <span className="status-label">{statusLabel}</span>
        {/* Tray */}
        <div className={`tray ${tray.length ? "up" : ""}`}>
          {tray.map((s) => (
            <div key={s.index} className="tray-slot filled">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cutoutUrl!} alt={s.name} />
            </div>
          ))}
          {/* empty slots for still-cutting stickers */}
          {detected
            .filter((s) => !tray.some((t) => t.index === s.index) && s.state !== "failed")
            .map((s) => (
              <div key={`e${s.index}`} className="tray-slot">
                <span className="slot-dot" />
              </div>
            ))}
        </div>

        {canTriage && (
          <button className="pill pill-red pill-big" onClick={onTriage}>
            name them →
          </button>
        )}
        {failed && (
          <button className="pill pill-ghost-dark" onClick={onDone}>
            back
          </button>
        )}
      </div>
    </div>
  );
}

// ===========================================================================
// Triage swipe-through
// ===========================================================================
function Triage({
  tray,
  onDone,
  sound,
}: {
  tray: Sticker[];
  onDone: () => void;
  sound: ReturnType<typeof useCeremonySound>;
}) {
  const [idx, setIdx] = useState(0);
  const [names, setNames] = useState<Record<number, string>>(() =>
    Object.fromEntries(tray.map((s) => [s.index, s.name])),
  );
  const [editing, setEditing] = useState(false);
  const [added, setAdded] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x0: number; dx: number; dragging: boolean }>({ x0: 0, dx: 0, dragging: false });

  const cur = tray[idx];

  const go = (dir: number) => {
    const next = idx + dir;
    if (next < 0 || next >= tray.length) return;
    setEditing(false);
    setIdx(next);
    sound.tick();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest(".nm, .nm-input")) return;
    drag.current = { x0: e.clientX, dx: 0, dragging: true };
    cardRef.current?.setPointerCapture(e.pointerId);
    if (cardRef.current) cardRef.current.style.transition = "none";
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.dragging || !cardRef.current) return;
    drag.current.dx = e.clientX - drag.current.x0;
    cardRef.current.style.transform = `translateX(${drag.current.dx}px) rotate(${drag.current.dx * 0.04}deg)`;
  };
  const endDrag = () => {
    if (!drag.current.dragging || !cardRef.current) return;
    drag.current.dragging = false;
    const dx = drag.current.dx;
    const canGo = (dx < 0 && idx < tray.length - 1) || (dx > 0 && idx > 0);
    cardRef.current.style.transition = "transform .28s cubic-bezier(.25,.9,.3,1.2)";
    if (Math.abs(dx) > 60 && canGo) {
      go(dx < 0 ? 1 : -1);
    }
    cardRef.current.style.transform = "translateX(0) rotate(0)";
  };

  const commitName = (v: string) => {
    setNames((prev) => ({ ...prev, [cur.index]: (v.trim() || cur.name).toLowerCase() }));
    setEditing(false);
  };

  const addToLibrary = () => {
    // Local stub for now — library persistence is a later stream. Log + store.
    const payload = tray.map((s) => ({ index: s.index, name: names[s.index], cutoutUrl: s.cutoutUrl, provider: s.provider }));
    try {
      const prev = JSON.parse(localStorage.getItem("stickerbook:library") ?? "[]");
      localStorage.setItem("stickerbook:library", JSON.stringify([...prev, ...payload]));
    } catch {}
    // eslint-disable-next-line no-console
    console.log("[stickerbook] added to library:", payload);
    sound.success();
    setAdded(true);
    setTimeout(onDone, 650);
  };

  if (!cur) return null;

  return (
    <div className="triage">
      <div className="triage-head">
        <span className="triage-count">
          {idx + 1} / {tray.length}
        </span>
      </div>

      <div className="card-zone">
        <div
          ref={cardRef}
          key={cur.index}
          className="tcard settle"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cur.cutoutUrl!} alt={names[cur.index]} />
          </div>
          {editing ? (
            <input
              className="nm-input"
              defaultValue={names[cur.index]}
              maxLength={40}
              autoCapitalize="none"
              autoFocus
              onBlur={(e) => commitName(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") { e.currentTarget.value = names[cur.index]; e.currentTarget.blur(); }
              }}
            />
          ) : (
            <span className="nm" role="button" tabIndex={0} onClick={() => setEditing(true)}>
              {names[cur.index]}
            </span>
          )}
          <div className="ai-tag">
            ai read: <b>{cur.name}</b> · {(cur.confidence * 100).toFixed(0)}% · {cur.provider}
          </div>
        </div>
      </div>

      <div className="dots">
        {tray.map((s, i) => (
          <i key={s.index} className={i === idx ? "on" : ""} />
        ))}
      </div>

      <div className="triage-actions">
        {idx < tray.length - 1 ? (
          <button className="pill pill-ghost-dark" onClick={() => go(1)}>
            next →
          </button>
        ) : (
          <button className={`pill pill-red pill-big ${added ? "added" : ""}`} onClick={addToLibrary} disabled={added}>
            {added ? "added ✓" : `add ${tray.length} to library`}
          </button>
        )}
      </div>
    </div>
  );
}

// ===========================================================================
// Done screen
// ===========================================================================
function DoneScreen({
  tray,
  onAgain,
  sound,
}: {
  tray: Sticker[];
  onAgain: () => void;
  sound: ReturnType<typeof useCeremonySound>;
}) {
  useEffect(() => {
    sound.success();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="done">
      <h2 className="done-h2">in your library.</h2>
      <div className="done-row">
        {tray.map((s, i) => (
          <div key={s.index} className="mini" style={{ ["--rot" as string]: `${(i % 2 ? 1 : -1) * (3 + i)}deg` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.cutoutUrl!} alt={s.name} />
          </div>
        ))}
      </div>
      <button className="pill pill-red pill-big" onClick={onAgain}>
        scan more →
      </button>
    </div>
  );
}

// ===========================================================================
// Scoped styles (ported choreography from prototypes/capture.html)
// ===========================================================================
function FlowStyles() {
  return (
    <style jsx global>{`
      .theater {
        position: fixed;
        inset: 0;
        background: #0a0a0a;
        color: #fff;
        overflow: hidden;
        font-family: var(--font-inter-tight), system-ui, sans-serif;
      }
      .hidden { display: none; }

      /* pills */
      .pill {
        border-radius: 999px;
        font-weight: 800;
        text-transform: lowercase;
        border: 2.5px solid #0a0a0a;
        cursor: pointer;
        transition: transform 0.1s, box-shadow 0.1s;
        padding: 12px 22px;
        font-size: 15px;
      }
      .pill:active { transform: translate(2px, 2px); }
      .pill-big { font-size: 17px; padding: 15px 30px; box-shadow: 4px 4px 0 #0a0a0a; }
      .pill-red { background: #ff2300; color: #fff; border-color: #0a0a0a; }
      .pill-ghost { background: #fff; color: #0a0a0a; }
      .pill-ghost-dark { background: rgba(255,255,255,0.1); color: #fff; border-color: #fff; }
      .pill.added { background: #00c46a; }

      /* intro */
      .intro { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 32px; text-align: center; }
      .badge { display: inline-flex; align-items: center; gap: 8px; background: #fff; color: #0a0a0a; border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
      .badge-dot { width: 8px; height: 8px; border-radius: 999px; background: #ff2300; }
      .intro-h1 { font-family: var(--font-archivo), sans-serif; font-weight: 900; font-size: clamp(38px, 11vw, 60px); text-transform: lowercase; line-height: 0.95; letter-spacing: -0.02em; }
      .intro-p { max-width: 34ch; color: rgba(255,255,255,0.7); font-size: 16px; font-weight: 500; }
      .warn { max-width: 34ch; background: #ffd500; color: #0a0a0a; border-radius: 14px; padding: 12px 16px; font-size: 14px; font-weight: 600; }
      .intro-actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 6px; }
      .scrawl { font-family: var(--font-caveat), cursive; font-size: 22px; font-weight: 700; transform: rotate(-5deg); color: #ffd500; }

      /* viewfinder */
      .vf { position: absolute; inset: 0; }
      .vf-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      .vf-scrim { position: absolute; inset: 0; background: radial-gradient(circle at 50% 44%, transparent 40%, rgba(0,0,0,0.45)); }
      .vf-frame { position: absolute; left: 18px; right: 18px; top: 84px; bottom: 150px; pointer-events: none; z-index: 4; opacity: 0.95; }
      .vf-frame .c { position: absolute; width: 26px; height: 26px; border: 3.5px solid #fff; border-radius: 2px; }
      .c1 { top: 0; left: 0; border-right: 0; border-bottom: 0; border-top-left-radius: 14px; }
      .c2 { top: 0; right: 0; border-left: 0; border-bottom: 0; border-top-right-radius: 14px; }
      .c3 { bottom: 0; left: 0; border-right: 0; border-top: 0; border-bottom-left-radius: 14px; }
      .c4 { bottom: 0; right: 0; border-left: 0; border-top: 0; border-bottom-right-radius: 14px; }
      .shimmer { position: absolute; left: 0; right: 0; height: 34%; top: -40%;
        background: linear-gradient(180deg, transparent 0%, rgba(0,196,106,0) 20%, rgba(0,196,106,0.14) 48%, rgba(255,255,255,0.10) 52%, rgba(0,196,106,0) 80%, transparent 100%);
        animation: sweep 3.6s ease-in-out infinite; }
      @keyframes sweep { 0% { top: -40%; opacity: 0; } 12% { opacity: 1; } 88% { opacity: 1; } 100% { top: 106%; opacity: 0; } }
      .chip-row { position: absolute; top: 22px; left: 0; right: 0; display: flex; justify-content: center; z-index: 6; pointer-events: none; }
      .spot-chip { display: inline-flex; align-items: center; gap: 8px; background: #fff; color: #0a0a0a; border: 2px solid #0a0a0a; border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 800; box-shadow: 0 3px 0 #0a0a0a; }
      .pulse { width: 8px; height: 8px; border-radius: 999px; background: currentColor; animation: blink 1.1s ease-in-out infinite; }
      @keyframes blink { 50% { opacity: 0.25; } }
      .vf-upload { position: absolute; top: 20px; right: 16px; z-index: 7; padding: 8px 14px; font-size: 13px; }

      .shutter-wrap { position: absolute; bottom: 40px; left: 50%; transform: translateX(-50%); z-index: 20; width: 86px; height: 86px; }
      .shutter-btn { position: absolute; inset: 0; border-radius: 999px; background: #ff2300; border: 3.5px solid #0a0a0a; box-shadow: 4px 4px 0 #0a0a0a, inset 0 0 0 5px rgba(255,255,255,0.85); cursor: pointer; padding: 0; transition: transform 0.1s, box-shadow 0.1s; }
      .shutter-wrap.pressed .shutter-btn { transform: translate(3px, 3px) scale(0.94); box-shadow: 1px 1px 0 #0a0a0a, inset 0 0 0 5px rgba(255,255,255,0.85); }
      .haptic-switch { position: absolute; inset: 0; margin: 0; opacity: 0; z-index: 5; width: 100%; height: 100%; cursor: pointer; -webkit-appearance: none; appearance: none; }

      /* ceremony */
      .ceremony { position: absolute; inset: 0; display: flex; flex-direction: column; }
      .freeze-wrap { position: relative; flex: 1; overflow: hidden; }
      .freeze-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; animation: freezeIn 0.4s cubic-bezier(.2,.9,.3,1.1); }
      @keyframes freezeIn { from { transform: scale(1.03); } to { transform: scale(1); } }
      .region { position: absolute; }
      .region svg { overflow: visible; display: block; width: 100%; height: 100%; }
      .region .trace { fill: rgba(0,196,106,0.06); stroke: #00c46a; stroke-width: 3.2; filter: drop-shadow(0 0 7px rgba(0,196,106,0.9)); stroke-dasharray: 100; stroke-dashoffset: 100; vector-effect: non-scaling-stroke; }
      .region.traced .trace { animation: traceIn 0.6s cubic-bezier(0.3,0.8,0.3,1) forwards, tracePulse 2.6s ease-in-out 0.7s infinite; }
      @keyframes traceIn { to { stroke-dashoffset: 0; } }
      @keyframes tracePulse { 0%,100% { stroke-width: 3.2; } 50% { stroke-width: 4.4; } }
      .region .badge-n { position: absolute; top: -9px; left: -9px; width: 26px; height: 26px; background: #00c46a; color: #04210f; border: 2px solid #04210f; border-radius: 999px; display: grid; place-items: center; font-family: var(--font-archivo), sans-serif; font-weight: 900; font-size: 13px; }
      .region.peeled { opacity: 0.28; transition: opacity 0.5s; }
      .region.peeled .trace { animation: none; stroke-dashoffset: 0; stroke: rgba(255,255,255,0.7); filter: none; fill: rgba(0,0,0,0.25); stroke-dasharray: 6 6; }
      .region.peeled .badge-n { opacity: 0; }

      .ceremony-bar { padding: 16px 16px calc(env(safe-area-inset-bottom) + 24px); display: flex; flex-direction: column; align-items: center; gap: 14px; background: linear-gradient(180deg, transparent, rgba(0,0,0,0.6)); }
      .status-label { font-weight: 700; font-size: 15px; color: rgba(255,255,255,0.85); }
      .tray { display: flex; gap: 10px; padding: 9px 14px; background: rgba(255,255,255,0.96); border: 2.5px solid #0a0a0a; border-radius: 22px; box-shadow: 4px 4px 0 #0a0a0a; min-height: 74px; align-items: center; transform: translateY(20px); opacity: 0.4; transition: transform 0.5s cubic-bezier(0.2,0.9,0.25,1.1), opacity 0.3s; max-width: 92vw; overflow-x: auto; }
      .tray.up { transform: translateY(0); opacity: 1; }
      .tray-slot { width: 56px; height: 56px; flex: 0 0 auto; border-radius: 16px; border: 2px dashed #c9c9cf; background: #f5f5f7; display: grid; place-items: center; }
      .tray-slot.filled { border: 2px solid #0a0a0a; background: #fff; animation: slotPop 0.3s cubic-bezier(.3,.9,.4,1.2); }
      @keyframes slotPop { 0% { transform: scale(1.25); } 55% { transform: scale(0.94); } 100% { transform: scale(1); } }
      .tray-slot img { width: 50px; height: 50px; object-fit: contain; }
      .slot-dot { width: 8px; height: 8px; border-radius: 999px; background: #c9c9cf; animation: blink 1.1s ease-in-out infinite; }

      /* triage */
      .triage { position: absolute; inset: 0; display: flex; flex-direction: column; background: #f6f6f4; color: #0a0a0a; }
      .triage-head { padding: 18px; display: flex; justify-content: center; }
      .triage-count { font-weight: 800; font-size: 14px; color: #6b6b70; }
      .card-zone { flex: 1; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; touch-action: pan-y; }
      .tcard { width: min(78vw, 340px); background: #fff; border: 2.5px solid #0a0a0a; border-radius: 22px; box-shadow: 6px 6px 0 #0a0a0a; padding: 22px 20px 24px; text-align: center; will-change: transform; user-select: none; -webkit-user-select: none; }
      .tcard.settle { animation: wobbleIn 0.55s cubic-bezier(0.3,0.9,0.35,1) both; }
      @keyframes wobbleIn { 0% { transform: rotate(-2.5deg) scale(0.97); } 45% { transform: rotate(1.4deg) scale(1.015); } 75% { transform: rotate(-0.6deg) scale(1); } 100% { transform: rotate(0) scale(1); } }
      .tcard .art { border-radius: 16px; border: 2px solid #e7e7e9; background: radial-gradient(circle at 30% 26%, #fff, #f3f3f5 68%); display: grid; place-items: center; padding: 16px; margin-bottom: 18px; aspect-ratio: 1/1; }
      .tcard .art img { max-width: 88%; max-height: 88%; filter: drop-shadow(0 8px 14px rgba(0,0,0,0.2)); transform: rotate(-2deg); }
      .tcard .nm { font-family: var(--font-archivo), sans-serif; font-weight: 900; font-size: 24px; letter-spacing: -0.02em; text-transform: lowercase; cursor: pointer; display: inline-block; border-bottom: 3px dashed #d8d8dc; padding-bottom: 4px; max-width: 100%; }
      .tcard .nm-input { font-family: var(--font-archivo), sans-serif; font-weight: 900; font-size: 24px; letter-spacing: -0.02em; text-transform: lowercase; text-align: center; width: 100%; border: none; border-bottom: 3px solid #ff2300; outline: none; background: #fff; padding: 0 0 4px; color: #0a0a0a; }
      .tcard .ai-tag { margin-top: 10px; font-size: 11.5px; font-weight: 700; color: #6b6b70; text-transform: lowercase; }
      .tcard .ai-tag b { color: #8b5cf6; }
      .dots { display: flex; justify-content: center; gap: 7px; margin: 14px 0; }
      .dots i { width: 8px; height: 8px; border-radius: 999px; background: #d9d9de; transition: background 0.25s, transform 0.25s; }
      .dots i.on { background: #0a0a0a; transform: scale(1.25); }
      .triage-actions { padding: 0 18px calc(env(safe-area-inset-bottom) + 24px); display: flex; justify-content: center; }

      /* done */
      .done { position: absolute; inset: 0; background: #f6f6f4; color: #0a0a0a; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 32px; }
      .done-h2 { font-family: var(--font-archivo), sans-serif; font-weight: 900; font-size: clamp(30px, 9vw, 48px); text-transform: lowercase; letter-spacing: -0.02em; }
      .done-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; max-width: 90vw; }
      .mini { width: 64px; height: 64px; border-radius: 16px; background: #fff; border: 2px solid #0a0a0a; box-shadow: 3px 3px 0 #0a0a0a; display: grid; place-items: center; transform: rotate(var(--rot)); }
      .mini img { width: 52px; height: 52px; object-fit: contain; }

      @media (prefers-reduced-motion: reduce) {
        .shimmer, .pulse, .slot-dot { animation: none; }
        .region.traced .trace { animation: traceIn 0.01s forwards; }
        .tcard.settle, .freeze-img, .tray-slot.filled { animation: none; }
      }
    `}</style>
  );
}

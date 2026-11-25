"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, RefreshCw, RotateCcw, SwitchCamera, Timer, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn, todayISO } from "@/lib/utils";

type Facing = "user" | "environment";
type Shot = { blob: Blob; url: string; date: string };

const TIMERS = [0, 3, 10] as const;

/**
 * Live camera capture for the Daily Look streak.
 * There is deliberately no file input: the only way to post is a photo taken right now.
 * She always sees a preview first, and can retake as often as she likes before posting.
 */
export function LiveCamera({
  open,
  onClose,
  onSubmit,
  title = "Today's look · live",
  confirmLabel = "Post today's look",
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (photo: Blob, date: string) => Promise<void>;
  title?: string;
  confirmLabel?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [canFlip, setCanFlip] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState<(typeof TIMERS)[number]>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [posting, setPosting] = useState(false);
  const [flash, setFlash] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setReady(false);
  }, []);

  // Start (or restart) the camera whenever it's open and we're not reviewing a shot.
  useEffect(() => {
    if (!open || shot) return;
    let cancelled = false;
    setError(null);
    (async () => {
      if (typeof window === "undefined" || !window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError("The camera needs a secure (https) connection. Open RR Closet from its https link to take today's look.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1440 }, height: { ideal: 1920 } },
          audio: false,
        });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => undefined);
        }
        setReady(true);
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        setCanFlip(devices.filter((d) => d.kind === "videoinput").length > 1);
      } catch (e) {
        const name = (e as DOMException)?.name;
        setError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "Camera access is blocked. Allow the camera for RR Closet in your browser settings, then try again."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "No camera was found on this device."
              : name === "NotReadableError"
                ? "Your camera is being used by another app. Close it and try again."
                : "We couldn't start the camera. Please try again.",
        );
      }
    })();
    return () => {
      cancelled = true;
      stop();
    };
  }, [open, shot, facing, attempt, stop]);

  // Lock page scroll and reset state while the camera is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    setShot((s) => {
      if (s) URL.revokeObjectURL(s.url);
      return null;
    });
    setCountdown(null);
    setPosting(false);
  }, [open]);

  const capture = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, 1440 / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * scale);
    const h = Math.round(v.videoHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Mirror selfies so the photo matches what she saw on screen.
    if (facing === "user") {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, w, h);
    const date = todayISO();
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stop();
        setShot({ blob, url: URL.createObjectURL(blob), date });
      },
      "image/jpeg",
      0.88,
    );
  }, [facing, stop]);

  const shoot = () => {
    if (!ready || countdown !== null) return;
    if (!timer) return capture();
    setCountdown(timer);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      capture();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown, capture]);

  const retake = () => {
    if (shot) URL.revokeObjectURL(shot.url);
    setShot(null);
  };

  const post = async () => {
    if (!shot) return;
    setPosting(true);
    try {
      await onSubmit(shot.blob, shot.date);
    } catch {
      // The caller shows the error; keep the preview so she can try posting again.
    } finally {
      setPosting(false);
    }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[80] flex h-[100dvh] flex-col bg-black text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Top bar */}
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),1rem)]">
            <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full bg-black/40 backdrop-blur" aria-label="Close camera">
              <X className="size-5" />
            </button>
            <p className="rounded-full bg-black/40 px-3 py-1.5 text-xs font-semibold backdrop-blur">{shot ? "Preview" : title}</p>
            {!shot ? (
              <button
                type="button"
                onClick={() => setTimer((t) => TIMERS[(TIMERS.indexOf(t) + 1) % TIMERS.length])}
                className={cn("flex h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold backdrop-blur", timer ? "bg-aqua text-emerald-ink" : "bg-black/40")}
                aria-label={`Self-timer: ${timer ? `${timer} seconds` : "off"}`}
              >
                <Timer className="size-4" /> {timer ? `${timer}s` : "Off"}
              </button>
            ) : (
              <span className="size-11" />
            )}
          </div>

          {/* Viewfinder / preview */}
          <div className="relative flex-1 overflow-hidden">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={cn("h-full w-full object-cover", facing === "user" && "-scale-x-100", (shot || error) && "invisible")}
            />
            {shot && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shot.url} alt="Your look, ready to post" className="absolute inset-0 h-full w-full object-contain" />
            )}
            {!ready && !shot && !error && <p className="absolute inset-0 grid place-items-center text-sm text-white/70">Starting camera…</p>}
            {error && (
              <div className="absolute inset-0 grid place-items-center p-8 text-center">
                <div>
                  <p className="font-display text-2xl font-semibold">Camera unavailable</p>
                  <p className="mt-2 text-sm text-white/75">{error}</p>
                  <Button variant="glass" className="mt-5" onClick={() => { setError(null); setAttempt((n) => n + 1); }}>
                    <RefreshCw /> Try again
                  </Button>
                </div>
              </div>
            )}
            <AnimatePresence>
              {countdown !== null && countdown > 0 && (
                <motion.span
                  key={countdown}
                  initial={{ scale: 1.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  className="absolute inset-0 grid place-items-center font-display text-[8rem] font-bold drop-shadow-lg"
                  aria-live="assertive"
                >
                  {countdown}
                </motion.span>
              )}
            </AnimatePresence>
            {flash && <div className="absolute inset-0 bg-white" aria-hidden />}
          </div>

          {/* Controls */}
          <div className="z-10 bg-gradient-to-t from-black via-black/90 to-transparent px-6 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-5">
            {shot ? (
              <div className="mx-auto flex max-w-md items-center gap-3">
                <Button variant="glass" size="lg" className="flex-1 !text-ink" onClick={retake} disabled={posting}>
                  <RotateCcw /> Retake
                </Button>
                <Button size="lg" className="flex-1" onClick={post} loading={posting}>
                  <Check /> {confirmLabel}
                </Button>
              </div>
            ) : (
              <div className="mx-auto flex max-w-md items-center justify-between">
                <span className="w-12 text-center text-[0.65rem] leading-tight text-white/60">Live only</span>
                <button
                  type="button"
                  onClick={shoot}
                  disabled={!ready || countdown !== null}
                  className="grid size-20 place-items-center rounded-full border-4 border-white/90 transition active:scale-90 disabled:opacity-40"
                  aria-label="Take photo"
                >
                  <span className="size-[3.9rem] rounded-full bg-white" />
                </button>
                {canFlip ? (
                  <button type="button" onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} className="grid size-12 place-items-center rounded-full bg-white/15" aria-label="Switch camera">
                    <SwitchCamera className="size-5" />
                  </button>
                ) : (
                  <span className="w-12" />
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

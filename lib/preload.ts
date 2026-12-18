import { useGLTF } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FLEET_IMAGES, ONBOARD_IMAGES } from "@/lib/images";
import { JET_MODEL_URL, probeWebGL } from "@/components/three/JetModel";

gsap.registerPlugin(ScrollTrigger);

export type PreloadTaskId =
  | "fonts"
  | "heroFilm"
  | "images"
  | "model"
  | "gpuWarmup"
  | "layoutSetup";

export interface PreloadTaskWeight {
  id: PreloadTaskId;
  label: string;
  weight: number;
  timeoutMs: number;
}

export const PRELOAD_TASKS: PreloadTaskWeight[] = [
  { id: "fonts", label: "Fonts", weight: 0.1, timeoutMs: 4000 },
  { id: "heroFilm", label: "Hero film", weight: 0.35, timeoutMs: 12000 },
  { id: "images", label: "Section images", weight: 0.2, timeoutMs: 8000 },
  { id: "model", label: "3D jet model", weight: 0.1, timeoutMs: 8000 },
  { id: "gpuWarmup", label: "GPU & WebGL warm-up", weight: 0.15, timeoutMs: 6000 },
  { id: "layoutSetup", label: "Scroll & layout setup", weight: 0.1, timeoutMs: 4000 },
];

const FOOTER_PHOTO_PRIMARY =
  "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=2200&q=80";
const FOOTER_PHOTO_PRIMARY_BLUR =
  "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=60&q=40";

// Module-level coordination for CTA WebGL warm-up and ScrollTrigger single setup
let gpuWarmupDone = false;
let gpuWarmupResolvers: Array<() => void> = [];
let preloaderRevealDone = false;
let revealListeners: Array<() => void> = [];

export function markGpuWarmupComplete(): void {
  gpuWarmupDone = true;
  const pending = gpuWarmupResolvers;
  gpuWarmupResolvers = [];
  pending.forEach((resolve) => resolve());
}

export function isGpuWarmupComplete(): boolean {
  return gpuWarmupDone;
}

export function waitForGpuWarmup(): Promise<void> {
  if (gpuWarmupDone) return Promise.resolve();
  return new Promise<void>((resolve) => {
    gpuWarmupResolvers.push(resolve);
  });
}

export function markPreloaderReveal(): void {
  preloaderRevealDone = true;
  const listeners = revealListeners;
  revealListeners = [];
  listeners.forEach((fn) => fn());
}

export function hasPreloaderRevealed(): boolean {
  return preloaderRevealDone;
}

export function subscribePreloaderReveal(fn: () => void): () => void {
  if (preloaderRevealDone) {
    fn();
    return () => {};
  }
  revealListeners.push(fn);
  return () => {
    revealListeners = revealListeners.filter((item) => item !== fn);
  };
}

function withTimeout<T>(
  label: string,
  timeoutMs: number,
  work: (report: (fraction: number) => void) => Promise<T>,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = (timedOut: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (timedOut) {
        console.warn(`[preloader] Task "${label}" timed out after ${timeoutMs}ms, continuing.`);
      }
      onProgress(1);
      resolve();
    };

    const timer = window.setTimeout(() => finish(true), timeoutMs);

    try {
      work((fraction) => {
        if (!settled) {
          onProgress(Math.max(0, Math.min(1, fraction)));
        }
      })
        .then(() => finish(false))
        .catch((err) => {
          console.warn(`[preloader] Task "${label}" error:`, err);
          finish(false);
        });
    } catch (err) {
      console.warn(`[preloader] Task "${label}" threw:`, err);
      finish(false);
    }
  });
}

async function preloadFonts(report: (f: number) => void): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) {
    report(1);
    return;
  }
  const descriptors = [
    '400 16px "Hanken Grotesk"',
    '500 16px "Hanken Grotesk"',
    '600 16px "Hanken Grotesk"',
    'italic 400 16px "Instrument Serif"',
  ];
  let loaded = 0;
  await Promise.all(
    descriptors.map(async (desc) => {
      try {
        await document.fonts.load(desc);
      } catch {
        // fallback gracefully
      } finally {
        loaded += 1;
        report(0.85 * (loaded / descriptors.length));
      }
    }),
  );
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }
  report(1);
}

async function decodeImageUrl(src: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
  });
}

async function preloadHeroFilm(report: (f: number) => void): Promise<void> {
  if (typeof window === "undefined") {
    report(1);
    return;
  }

  // Decode the matching hero poster first
  const isCropped = window.matchMedia("(max-aspect-ratio: 3/5)").matches;
  const posterUrl = isCropped ? "/film/film-first-phone.webp" : "/film/film-first.webp";
  await decodeImageUrl(posterUrl);
  report(0.2);

  // Locate the mounted .air-film video element without altering it
  const video = await new Promise<HTMLVideoElement | null>((resolve) => {
    let attempts = 0;
    const find = () => {
      const el = document.querySelector<HTMLVideoElement>("video.air-film");
      if (el && (el.currentSrc || el.getAttribute("src"))) {
        resolve(el);
        return;
      }
      attempts += 1;
      if (attempts > 180) {
        resolve(el);
        return;
      }
      requestAnimationFrame(find);
    };
    find();
  });

  if (!video) {
    report(1);
    return;
  }

  const computeBufferFraction = (): { ready: boolean; fraction: number } => {
    const dur = video.duration;
    const hasMeta = Number.isFinite(dur) && dur > 0;
    let maxEnd = 0;
    if (video.buffered && video.buffered.length > 0) {
      for (let i = 0; i < video.buffered.length; i += 1) {
        const end = video.buffered.end(i);
        if (end > maxEnd) maxEnd = end;
      }
    }
    const ratio = hasMeta ? Math.min(1, maxEnd / dur) : video.readyState >= 3 ? 0.5 : 0;
    const ready = video.readyState >= 3 && hasMeta && ratio >= 0.9;
    return { ready, fraction: 0.2 + 0.8 * ratio };
  };

  const initial = computeBufferFraction();
  report(initial.fraction);
  if (initial.ready) {
    report(1);
    return;
  }

  await new Promise<void>((resolve) => {
    let resolved = false;
    const cleanup = () => {
      video.removeEventListener("progress", onCheck);
      video.removeEventListener("canplaythrough", onCheck);
      video.removeEventListener("loadeddata", onCheck);
      video.removeEventListener("loadedmetadata", onCheck);
      video.removeEventListener("error", onDone);
      window.clearInterval(pollId);
    };

    const onDone = () => {
      if (resolved) return;
      resolved = true;
      cleanup();
      report(1);
      resolve();
    };

    const onCheck = () => {
      const state = computeBufferFraction();
      report(state.fraction);
      if (state.ready) {
        onDone();
      }
    };

    video.addEventListener("progress", onCheck);
    video.addEventListener("canplaythrough", onCheck);
    video.addEventListener("loadeddata", onCheck);
    video.addEventListener("loadedmetadata", onCheck);
    video.addEventListener("error", onDone);
    const pollId = window.setInterval(onCheck, 120);
  });
}

async function preloadImages(report: (f: number) => void): Promise<void> {
  const urls = [
    FLEET_IMAGES.light.src,
    FLEET_IMAGES.midsize.src,
    FLEET_IMAGES.superMidsize.src,
    FLEET_IMAGES.heavy.src,
    ONBOARD_IMAGES.cabin.src,
    ONBOARD_IMAGES.table.src,
    ONBOARD_IMAGES.quiet.src,
    ONBOARD_IMAGES.window.src,
    FOOTER_PHOTO_PRIMARY,
    FOOTER_PHOTO_PRIMARY_BLUR,
  ];

  const total = urls.length;
  let completed = 0;
  let cursor = 0;
  const maxConcurrency = 3;

  const worker = async () => {
    while (cursor < total) {
      const idx = cursor;
      cursor += 1;
      await decodeImageUrl(urls[idx]);
      completed += 1;
      report(completed / total);
    }
  };

  await Promise.all(Array.from({ length: maxConcurrency }, () => worker()));
  report(1);
}

async function preloadJetGlb(report: (f: number) => void): Promise<void> {
  useGLTF.preload(JET_MODEL_URL);
  report(0.25);
  try {
    const res = await fetch(JET_MODEL_URL);
    if (res.ok) {
      await res.arrayBuffer();
    }
  } catch {
    // Non-fatal; useGLTF handles suspend/error boundaries
  }
  report(1);
}

async function warmGpuScene(report: (f: number) => void): Promise<void> {
  const probe = probeWebGL();
  if (!probe.supported) {
    markGpuWarmupComplete();
    report(1);
    return;
  }
  report(0.2);
  await waitForGpuWarmup();
  report(1);
}

async function setupLayoutAndScroll(report: (f: number) => void): Promise<void> {
  // Wait for key sections to exist in DOM and let browser lay out two animation frames
  await new Promise<void>((resolve) => {
    let attempts = 0;
    const check = () => {
      const ready =
        document.readyState !== "loading" &&
        Boolean(document.getElementById("journey")) &&
        Boolean(document.getElementById("fleet")) &&
        Boolean(document.getElementById("on-board")) &&
        Boolean(document.getElementById("quote")) &&
        Boolean(document.getElementById("faq"));
      attempts += 1;
      if (ready || attempts > 90) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
        return;
      }
      requestAnimationFrame(check);
    };
    check();
  });

  report(0.6);
  try {
    ScrollTrigger.refresh();
  } catch {
    // ignore
  }
  report(1);
}

export interface RunPreloadOptions {
  onProgress: (weightedProgress: number) => void;
  signal?: AbortSignal;
}

export async function runAllPreloadTasks({ onProgress, signal }: RunPreloadOptions): Promise<void> {
  const fractions: Record<PreloadTaskId, number> = {
    fonts: 0,
    heroFilm: 0,
    images: 0,
    model: 0,
    gpuWarmup: 0,
    layoutSetup: 0,
  };

  const emit = () => {
    if (signal?.aborted) return;
    let total = 0;
    for (const task of PRELOAD_TASKS) {
      total += fractions[task.id] * task.weight;
    }
    onProgress(Math.max(0, Math.min(1, total)));
  };

  const update = (id: PreloadTaskId) => (fraction: number) => {
    fractions[id] = Math.max(fractions[id], Math.min(1, fraction));
    emit();
  };

  const runners: Record<PreloadTaskId, (r: (f: number) => void) => Promise<void>> = {
    fonts: preloadFonts,
    heroFilm: preloadHeroFilm,
    images: preloadImages,
    model: preloadJetGlb,
    gpuWarmup: warmGpuScene,
    layoutSetup: setupLayoutAndScroll,
  };

  await Promise.all(
    PRELOAD_TASKS.map((task) =>
      withTimeout(task.label, task.timeoutMs, runners[task.id], update(task.id)),
    ),
  );
}

export function requestIdleOnce(timeoutMs = 500): Promise<void> {
  return new Promise<void>((resolve) => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(() => resolve(), { timeout: timeoutMs });
    } else {
      window.setTimeout(() => resolve(), 16);
    }
  });
}

export interface FrameStabilityOptions {
  medianMaxMs?: number;
  spikeMaxMs?: number;
  maxWaitMs?: number;
}

/**
 * Samples consecutive requestAnimationFrame deltas and resolves once
 * main-thread frame pacing is smooth (median <= 18ms, no spike > 40ms in last 10 frames)
 * or when maxWaitMs is reached.
 */
export function runFrameStabilityGate(
  options: FrameStabilityOptions = {},
): Promise<void> {
  const medianMaxMs = options.medianMaxMs ?? 18;
  const spikeMaxMs = options.spikeMaxMs ?? 40;
  const maxWaitMs = options.maxWaitMs ?? 1500;

  return new Promise<void>((resolve) => {
    const deltas: number[] = [];
    const startTime = performance.now();
    let prev = startTime;
    let rafId = 0;
    let finished = false;

    const done = async () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(rafId);
      await requestIdleOnce(500);
      resolve();
    };

    const tick = (now: number) => {
      if (finished) return;
      const dt = now - prev;
      prev = now;

      if (dt > 0 && dt < 1000) {
        deltas.push(dt);
        if (deltas.length > 15) deltas.shift();
      }

      if (now - startTime >= maxWaitMs) {
        void done();
        return;
      }

      if (deltas.length >= 15) {
        const sorted = [...deltas].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        const lastTen = deltas.slice(-10);
        const hasSpike = lastTen.some((d) => d > spikeMaxMs);
        if (median <= medianMaxMs && !hasSpike) {
          void done();
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
  });
}

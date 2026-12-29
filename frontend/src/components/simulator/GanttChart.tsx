import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward, ZoomIn, ZoomOut } from "lucide-react";
import type { ExecutionSegment } from "../../types";
import { cn } from "../../utils/cn";
import { Button } from "../common/Button";

const PALETTE = [
  "#06B6D4", "#22C55E", "#F59E0B", "#A78BFA", "#F472B6", "#38BDF8", "#FB7185", "#34D399", "#FBBF24", "#818CF8"
];

function colorFor(processId: string, ids: string[]) {
  if (processId === "IDLE") return "#475569";
  const idx = ids.indexOf(processId);
  return PALETTE[(idx >= 0 ? idx : 0) % PALETTE.length];
}

type Props = {
  segments: ExecutionSegment[];
};

export function GanttChart({ segments }: Props) {
  const processIds = useMemo(
    () => Array.from(new Set(segments.filter(s => !s.isIdle).map(s => s.processId))),
    [segments]
  );

  const totalStart = segments.length ? Math.min(...segments.map(s => s.startTime)) : 0;
  const totalEnd = segments.length ? Math.max(...segments.map(s => s.endTime)) : 0;
  const totalDuration = Math.max(0, totalEnd - totalStart);

  const [zoom, setZoom] = useState(48); // px per time unit
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [cursor, setCursor] = useState(totalEnd); // current playback time
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);



  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastRef.current = null;
      return;
    }

    const tick = (ts: number) => {
      if (lastRef.current == null) lastRef.current = ts;
      const deltaMs = ts - lastRef.current;
      lastRef.current = ts;
      setCursor((prev) => {
        const next = prev + (deltaMs / 1000) * speed; // 1 time unit per second at 1x
        if (next >= totalEnd) {
          setPlaying(false);
          return totalEnd;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, speed, totalEnd]);

  const boundaries = useMemo(() => {
    const b = Array.from(new Set(segments.flatMap(s => [s.startTime, s.endTime]))).sort((a, b) => a - b);
    return b.length ? b : [0];
  }, [segments]);

  function step(dir: 1 | -1) {
    setPlaying(false);
    setCursor((prev) => {
      if (dir === 1) {
        const next = boundaries.find(b => b > prev + 0.001);
        return next ?? totalEnd;
      }
      const prevB = [...boundaries].reverse().find(b => b < prev - 0.001);
      return prevB ?? totalStart;
    });
  }

  function resetPlayback() {
    setPlaying(false);
    setCursor(totalStart);
  }

  function togglePlay() {
    setCursor((prev) => {
      if (prev >= totalEnd) return totalStart;
      return prev;
    });
    setPlaying((p) => !p);
  }

  if (segments.length === 0) return null;

  const width = Math.max(320, totalDuration * zoom);
  const cursorX = (Math.min(cursor, totalEnd) - totalStart) * zoom;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={togglePlay}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? "Pause" : cursor >= totalEnd ? "Replay" : "Play"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => step(-1)} className="w-9 px-0" aria-label="Previous step">
            <SkipBack size={15} />
          </Button>
          <Button size="sm" variant="secondary" onClick={() => step(1)} className="w-9 px-0" aria-label="Next step">
            <SkipForward size={15} />
          </Button>
          <Button size="sm" variant="secondary" onClick={resetPlayback} className="w-9 px-0" aria-label="Reset playback">
            <RotateCcw size={15} />
          </Button>
          <div className="flex items-center gap-2 ml-1">
            <span className="text-xs text-cloud-dim">Speed</span>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="h-9 rounded-lg border border-border bg-navy/40 px-2 text-sm text-cloud">
              {[0.5, 1, 1.5, 2, 4].map(s => <option key={s} value={s} className="bg-[#111A2E]">{s}x</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-cloud-dim mr-1">Zoom</span>
          <Button size="sm" variant="secondary" onClick={() => setZoom(z => Math.max(24, z - 8))} className="w-9 px-0" aria-label="Zoom out"><ZoomOut size={15} /></Button>
          <Button size="sm" variant="secondary" onClick={() => setZoom(z => Math.min(120, z + 8))} className="w-9 px-0" aria-label="Zoom in"><ZoomIn size={15} /></Button>
          <span className="text-xs text-cloud-dim w-14 text-right tabular-nums">{cursor.toFixed(1)} / {totalEnd}</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-navy/30">
        <div className="min-w-full p-4 sm:p-5" style={{ width: width + 80 }}>
          <div className="relative" style={{ width, height: 72 }}>
            {/* segments */}
            {segments.map((seg, i) => {
              const left = (seg.startTime - totalStart) * zoom;
              const w = Math.max(2, (seg.endTime - seg.startTime) * zoom);
              const color = colorFor(seg.processId, processIds);
              const revealedWidth = Math.max(0, Math.min(w, (cursor - seg.startTime) * zoom));

              return (
                <div
                  key={`${seg.processId}-${seg.startTime}-${i}`}
                  className="absolute top-0 h-12 rounded-lg border overflow-hidden group"
                  style={{
                    left,
                    width: w,
                    borderColor: seg.isIdle ? "rgba(148,163,184,0.25)" : color + "88",
                    backgroundColor: seg.isIdle ? "rgba(71,85,105,0.25)" : color + "22",
                  }}
                  title={`${seg.processName} | Start: ${seg.startTime} | End: ${seg.endTime} | Duration: ${seg.endTime - seg.startTime}`}
                >
                  {/* revealed fill */}
                  <div
                    className="absolute inset-y-0 left-0 transition-[width] duration-75"
                    style={{ width: revealedWidth, backgroundColor: seg.isIdle ? "rgba(148,163,184,0.20)" : color + "55" }}
                  />
                  <div className="relative z-10 flex h-full items-center justify-center px-1">
                    <span className={cn("text-[11px] font-semibold truncate", seg.isIdle ? "text-cloud-dim" : "text-cloud")}>
                      {w >= 28 ? seg.processName : ""}
                    </span>
                  </div>
                  {/* tooltip */}
                  <div className="pointer-events-none absolute left-1/2 top-[52px] z-20 hidden -translate-x-1/2 group-hover:block">
                    <div className="whitespace-nowrap rounded-lg border border-border bg-[#0F172A] px-3 py-2 text-[11px] text-cloud shadow-panel">
                      <div className="font-semibold text-cloud">{seg.processName}</div>
                      <div className="text-cloud-dim">Start: {seg.startTime} &nbsp; End: {seg.endTime}</div>
                      <div className="text-cloud-dim">Duration: {seg.endTime - seg.startTime}</div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* cursor line */}
            <div className="absolute top-0 bottom-0 w-px bg-cyan shadow-[0_0_0_1px_rgba(6,182,212,0.25)]" style={{ left: cursorX }}>
              <div className="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-cyan" />
            </div>
          </div>

          {/* time axis */}
          <div className="relative mt-2 h-6 border-t border-border/70" style={{ width }}>
            {boundaries.map((t) => (
              <div key={t} className="absolute top-0" style={{ left: (t - totalStart) * zoom }}>
                <div className="h-2 w-px bg-cloud-dim/40" />
                <div className="absolute top-2 -translate-x-1/2 text-[10px] text-cloud-dim tabular-nums">{t}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-cloud-dim">
        {processIds.map((pid) => (
          <div key={pid} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colorFor(pid, processIds) }} />
            <span>{pid}</span>
          </div>
        ))}
        {segments.some(s => s.isIdle) && (
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" />
            <span>Idle</span>
          </div>
        )}
      </div>
    </div>
  );
}

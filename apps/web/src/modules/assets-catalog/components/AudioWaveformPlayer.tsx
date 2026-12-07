"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

interface AudioWaveformPlayerProps {
  src: string;
  title: string;
  formatLabel?: string;
  fallbackDurationSec?: number;
}

function buildWaveformBars(seed: string, count = 56): number[] {
  const bars: number[] = [];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < count; i++) {
    h ^= i * 2654435761;
    h = Math.imul(h, 16777619);
    const norm = ((h >>> 0) % 100) / 100;
    const envelope = Math.sin(((i + 1) / (count + 1)) * Math.PI);
    const height = Math.round(18 + (norm * 0.65 + envelope * 0.35) * 76);
    bars.push(height);
  }
  return bars;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioWaveformPlayer({
  src,
  title,
  formatLabel = "48kHz Preview",
  fallbackDurationSec = 0,
}: AudioWaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDurationSec);

  const bars = useMemo(() => buildWaveformBars(src, 56), [src]);
  const progress = duration > 0 ? currentTime / duration : 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => setCurrentTime(audio.currentTime);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnded = () => setPlaying(false);

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
    };
  }, [src]);

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  }

  function toggleMute() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !muted;
    setMuted(!muted);
  }

  function seekToBar(index: number) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const ratio = (index + 0.5) / bars.length;
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      <audio ref={audioRef} src={src} preload="metadata" />

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={playing ? `Tạm dừng ${title}` : `Nghe thử ${title}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            {playing ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
              {title}
            </p>
            <p className="text-xs text-[var(--ink-muted)]">
              Audio Demo · {formatLabel}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono-num text-xs text-[var(--ink-secondary)]">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--ink-secondary)] hover:bg-[var(--bg-inset)]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Interactive click-to-seek waveform bars */}
      <div
        role="slider"
        aria-label="Thanh tiến trình âm thanh"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration || 100)}
        aria-valuenow={Math.round(currentTime)}
        tabIndex={0}
        className="mt-4 flex h-14 items-end gap-[3px]"
      >
        {bars.map((height, idx) => {
          const filled = idx / bars.length <= progress;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => seekToBar(idx)}
              aria-label={`Tua tới vị trí ${Math.round((idx / bars.length) * 100)}%`}
              className="group flex h-full flex-1 items-end focus:outline-none"
            >
              <span
                style={{ height: `${height}%` }}
                className={`block w-full rounded-t-[2px] transition-colors ${
                  filled
                    ? "bg-[var(--accent)]"
                    : "bg-[var(--border-strong)] group-hover:bg-[var(--ink-secondary)]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

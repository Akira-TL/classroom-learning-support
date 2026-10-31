"use client";

import { useEffect, useRef, useState } from "react";
import { batchAudioPath } from "../../../lib/care/labels/api";
import type { TagBatch } from "../../../lib/care/labels/types";
import { trackWindow } from "../../workspace/speech/track-time";
import { timeLabel } from "../../workspace/types";
import styles from "./labels.module.css";

export function BatchAudio({ batch, startMs, endMs, active }: {
  batch: TagBatch; startMs: number; endMs: number; active: boolean; onSaved: () => void;
}) {
  const [message, setMessage] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (!active) player.current?.pause(); }, [active]);
  useEffect(() => {
    const audio = player.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.pause();
      const bounds = trackWindow(startMs, endMs, 0, audio.duration);
      if (bounds.available) { audio.currentTime = bounds.start; setMessage(""); }
      else setMessage("音频范围不可用");
    }
  }, [startMs, endMs]);
  function range() {
    const audio = player.current;
    return trackWindow(startMs, endMs, 0, audio?.duration ?? 0);
  }
  function constrain() {
    const audio = player.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const bounds = range();
    if (!bounds.available || !active) { audio.pause(); return; }
    if (audio.currentTime < bounds.start) audio.currentTime = bounds.start;
    if (audio.currentTime >= bounds.end) {
      audio.pause(); if (audio.currentTime > bounds.end) audio.currentTime = bounds.end;
    }
  }
  if (!batch.audio_asset) return null;
  return <div className={styles.audio}>
    <p>原声回听 · {timeLabel(startMs)}—{timeLabel(endMs)}</p>
    <audio ref={player} controls preload="metadata"
      aria-label="标签对应原始音频" src={batchAudioPath(batch.classroom_id, batch.id)}
      onLoadedMetadata={() => {
        const audio = player.current; if (!audio) return;
        const bounds = range();
        if (!bounds.available) { setMessage("音频范围不可用"); return; }
        audio.currentTime = bounds.start;
      }} onPlay={() => {
        const audio = player.current;
        if (!audio || !active || !range().available) { audio?.pause(); return; }
        if (audio.currentTime >= range().end) audio.currentTime = range().start;
      }} onTimeUpdate={constrain} onSeeking={constrain}
      onError={() => setMessage("音频读取失败")} />
    {message && <p role="status">{message}</p>}
  </div>;
}

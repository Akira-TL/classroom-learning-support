"use client";

import { useEffect, useRef } from "react";
import { batchAudioPath } from "../../../lib/care/labels/api";
import type { TagBatch, TagValue } from "../../../lib/care/labels/types";

export function NoiseAudio({ batch, tag, active }: { batch: TagBatch; tag: TagValue; active: boolean }) {
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (!active) player.current?.pause(); }, [active]);
  if (!batch.audio_asset) return null;
  return <audio ref={player} controls preload="metadata" aria-label="声音片段"
    src={batchAudioPath(batch.classroom_id, batch.id)} onLoadedMetadata={() => {
      if (player.current) player.current.currentTime = tag.start_ms / 1000;
    }} onPlay={() => {
      const audio = player.current;
      if (!audio) return;
      if (!active) audio.pause();
      if (audio.currentTime >= tag.end_ms / 1000) audio.currentTime = tag.start_ms / 1000;
    }} onTimeUpdate={() => {
      const audio = player.current;
      if (audio && audio.currentTime >= tag.end_ms / 1000) { audio.pause(); audio.currentTime = tag.end_ms / 1000; }
    }} />;
}

"use client";

import { useEffect, useRef } from "react";
import type { Utterance } from "../lib/speech";
import { NativeAudio } from "./workspace/speech/native-audio";
import styles from "./workspace/workspace.module.css";

export function AudioPanel({ classroomId, utterance, active = true }: {
  classroomId: string; utterance: Utterance; onSaved: () => Promise<void>; active?: boolean;
}) {
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (!active) player.current?.pause(); }, [active]);
  useEffect(() => {
    const audio = player.current;
    if (audio && audio.readyState > 0) audio.currentTime = utterance.start_ms / 1000;
  }, [utterance.start_ms]);
  if (utterance.native_event) return <NativeAudio classroomId={classroomId} utterance={utterance} active={active} />;
  if (!utterance.audio_available) return null;
  const path = `/api/classrooms/${encodeURIComponent(classroomId)}/speech/`
    + `${encodeURIComponent(utterance.session_id)}/${encodeURIComponent(utterance.segment_id)}/audio`;
  return <div className={styles.audio}><audio ref={player} controls preload="metadata"
    aria-label="课堂录音" src={path} onLoadedMetadata={() => {
      if (player.current) player.current.currentTime = utterance.start_ms / 1000;
    }} onPlay={() => { if (!active) player.current?.pause(); }} /></div>;
}

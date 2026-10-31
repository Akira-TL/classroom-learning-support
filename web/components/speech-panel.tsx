"use client";

import { useEffect, useState } from "react";
import type { Classroom } from "../lib/types";
import { speech, type Utterance } from "../lib/speech";
import { ClassroomAnalysis } from "./workspace/analysis/panel";
import { segmentKey, type WorkspaceView } from "./workspace/types";
import styles from "./workspace/workspace.module.css";

export function SpeechPanel({ classroom, view = "review", active = true }: {
  classroom: Classroom; view?: WorkspaceView; active?: boolean;
  onViewChange?: (view: WorkspaceView) => void;
}) {
  const [timeline, setTimeline] = useState<Utterance[]>([]);
  const [selection, setSelection] = useState("");
  const [error, setError] = useState("");
  const current = timeline.find((item) => segmentKey(item) === selection) ?? timeline[0];
  async function refresh() {
    const records = await speech.timeline(classroom.id);
    setTimeline(records);
  }
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const records = await speech.timeline(classroom.id);
        if (!cancelled) { setTimeline(records); setError(""); }
      } catch (failure) {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "课堂读取失败");
      }
      if (!cancelled) timer = setTimeout(() => void load(), 3000);
    }
    void load();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [classroom.id, active]);
  return <section className={styles.root} data-view="review" aria-label="课堂分析">
    {error && <p role="alert">{error}</p>}
    <ClassroomAnalysis classroom={classroom} items={timeline} current={current}
      selected={current ? segmentKey(current) : ""} onSelect={(item) => setSelection(segmentKey(item))}
      onSaved={refresh} active={active} view={view} />
  </section>;
}

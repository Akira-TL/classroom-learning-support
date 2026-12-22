"use client";

import { useState } from "react";
import { tagNames, type TagBatch, type TagValue } from "../../../lib/care/labels/types";
import { BatchAudio } from "./audio";
import { timeLabel } from "../../workspace/types";
import styles from "./labels.module.css";

export function LabelPeriod({ title, batches, active, allowAudio, onSaved }: {
  title: string; batches: TagBatch[]; active: boolean; allowAudio: boolean; onSaved: () => void;
}) {
  const [selected, setSelected] = useState("");
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  function select(batch: TagBatch, tag: TagValue) {
    setSelected(`${batch.id}/${tag.tag_id}`); setRange({ start: tag.start_ms, end: tag.end_ms });
  }
  return <section className={styles.period}><h3>{title}</h3>
    {batches.map((batch) => {
      const extent = batch.captured_duration_ms ?? Math.max(...batch.tags.map((tag) => tag.end_ms), 1);
      const events = batch.tags.filter((tag) => tag.count > 0);
      return <article key={batch.id} className={styles.batch}>
        <header><time>{batch.observed_on}</time></header>
        {batch.captured_duration_ms !== null &&
          <p className={styles.muted}>时长 {timeLabel(batch.captured_duration_ms)}</p>}
        <div className={styles.timeline} aria-label={`${title}标签时间分布`}>
          {events.map((tag) => <button key={tag.tag_id} type="button"
            aria-label={`${tag.original_label} ${timeLabel(tag.start_ms)}至${timeLabel(tag.end_ms)}`}
            title={`${tag.original_label} · ${tag.count}次`} onClick={() => select(batch, tag)}
            style={{ left: `${tag.start_ms / extent * 100}%`,
              width: `${Math.max(.8,(tag.end_ms - tag.start_ms) / extent * 100)}%` }} />)}
        </div>
        <div className={styles.times}><span>00:00</span><span>{timeLabel(extent)}</span></div>
        {events.length === 0 && <p>此时段无相关事件。</p>}
        {events.map((tag) => <div key={tag.tag_id} className={styles.tag}>
          <button type="button" aria-pressed={selected === `${batch.id}/${tag.tag_id}`}
            onClick={() => select(batch, tag)}>{tagNames[tag.label]} · {tag.count} 次 ·
            {timeLabel(tag.start_ms)}—{timeLabel(tag.end_ms)}</button>
          {selected === `${batch.id}/${tag.tag_id}` && <>
            {allowAudio && batch.transcripts.filter((line) => line.start_ms < tag.end_ms
              && line.end_ms > tag.start_ms).map((line, index) => <blockquote key={index}>
                <button type="button" onClick={() => setRange({ start: line.start_ms, end: line.end_ms })}>
                  {timeLabel(line.start_ms)}—{timeLabel(line.end_ms)} · {line.text}</button></blockquote>)}
            {allowAudio && <BatchAudio batch={batch} startMs={range?.start ?? tag.start_ms}
              endMs={range?.end ?? tag.end_ms} active={active} onSaved={onSaved} />}
          </>}
        </div>)}
      </article>;
    })}
  </section>;
}


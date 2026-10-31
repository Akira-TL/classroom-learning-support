"use client";

import { useEffect, useState } from "react";
import { staffApi, type WholeReport } from "../../lib/care/classroom";
import { tagNames, type Perspective } from "../../lib/care/labels/types";
import common from "./care.module.css";
import styles from "./labels/labels.module.css";
import { AppIcon } from "../chrome/icons";

const roleNames: Record<string, string> = { teacher: "教师", head_teacher: "班主任", teaching_director: "教导主任" };

export function WholeClassPanel({ classroomId, active, perspective }: {
  classroomId: string; active: boolean; perspective: Perspective;
}) {
  const [report, setReport] = useState<WholeReport | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setError("");
    staffApi.report(classroomId).then((value) => { if (!cancelled) setReport(value); })
      .catch((failure: unknown) => {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "课堂报告读取失败");
      });
    return () => { cancelled = true; };
  }, [classroomId, active, perspective]);
  return <div className={styles.detail}>
    <header className={styles.detailHeader}><h2>整体课堂</h2>
      <span className={common.badge}>{roleNames[perspective]}</span></header>
    <div className={styles.detailScroll} tabIndex={0} aria-label="整体课堂报告">
      {error && <p role="alert">{error}</p>}
      {!report && !error && <p role="status">生成中…</p>}
      {report && <><article className={styles.report}><h2>课堂报告</h2><p>{report.content.summary}</p>
        <h3>课堂情况</h3><p>{report.content.change_explanation}</p>
        <h3>教学建议</h3><p>{report.content.followup}</p></article>
        <div className={styles.wholeMetrics}><article><h3><AppIcon name="publishing" />课堂发言</h3>
          <strong>{report.utterance_count}</strong></article>
          <article><h3><AppIcon name="review" />课堂提问</h3><strong>{report.question_count}</strong></article>
          <article><h3><AppIcon name="sound" />非语音声音</h3><strong>{report.sounds
            .filter((item) => item.label !== "inattention" && item.label !== "sleeping")
            .reduce((sum, item) => sum + item.count, 0)}</strong></article>
        </div></>}
    </div>
  </div>;
}

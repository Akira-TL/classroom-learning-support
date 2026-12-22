"use client";

import { useEffect, useState } from "react";
import { staffApi, type WholeReport } from "../../lib/care/classroom";
import type { Perspective } from "../../lib/care/labels/types";
import { ReportCards } from "./reports/cards";
import { PreviewActions } from "../presentation/actions";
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
    setReport(null); setError("");
    staffApi.report(classroomId).then((value) => { if (!cancelled) setReport(value); })
      .catch((failure: unknown) => {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "课堂报告读取失败");
      });
    return () => { cancelled = true; };
  }, [classroomId, active, perspective]);
  return <div className={styles.detail}>
    <header className={styles.detailHeader}><h2>整体课堂 <span className={common.badge}>{roleNames[perspective]}</span></h2>
      <PreviewActions actions={perspective === "teaching_director"
        ? [{ label: "下载汇总", icon: "download" }, { label: "添加教研记录", icon: "pen" }]
        : [{ label: "导出课堂报告", icon: "download" }, { label: "添加课堂笔记", icon: "pen" }]} />
    </header>
    <div className={styles.detailScroll} tabIndex={0} aria-label="整体课堂报告">
      {error && <p role="alert">{error}</p>}{!report && !error && <p role="status">报告生成中…</p>}
      {report && <><ReportCards parts={[
        { title: perspective === "teaching_director" ? "教学节奏" : "课堂报告", icon: "review", body: report.content.summary },
        { title: perspective === "teaching_director" ? "互动安排" : "课堂情况", icon: "sound",
          body: report.content.change_explanation },
        {
          title: perspective === "teaching_director" ? "资源支持" : "教学建议",
          icon: "teaching",
          body: report.content.followup,
        },
      ]} />
        <div className={styles.wholeMetrics}>
          <article>
            <h3><AppIcon name="publishing" />{report.speech_scope === "markers" ? "发言标记" : "课堂发言"}</h3>
          <strong>{report.utterance_count}</strong></article>
          <article><h3><AppIcon name="review" />课堂提问</h3><strong>{report.question_count}</strong></article>
          <article><h3><AppIcon name="sound" />非语音声音</h3><strong>{report.sounds
            .filter((item) => item.label !== "inattention" && item.label !== "sleeping")
            .reduce((sum, item) => sum + item.count, 0)}</strong></article>
        </div></>}
    </div>
  </div>;
}


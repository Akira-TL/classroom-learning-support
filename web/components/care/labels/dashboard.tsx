"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Classroom } from "../../../lib/types";
import { labelsApi } from "../../../lib/care/labels/api";
import { sameComparisonScope, weekPeriods } from "../../../lib/care/periods";
import {
  perspectives,
  type AutoExplanation,
  type Perspective,
  type TagComparison,
} from "../../../lib/care/labels/types";
import { LabelPeriod } from "./period";
import { AutomaticReport } from "./explanation";
import { ComparisonCharts } from "../reports/comparison";
import { PreviewActions } from "../../presentation/actions";
import common from "../care.module.css";
import styles from "./labels.module.css";

export function LabelDashboard({ classroom, student, active, initialPerspective = "teacher" }: {
  classroom: Classroom; student: string; active: boolean; initialPerspective?: Perspective;
}) {
  const periods = useMemo(() => weekPeriods(classroom.date), [classroom.date]);
  const [comparison, setComparison] = useState<TagComparison | null>(null);
  const [error, setError] = useState("");
  const [explanation, setExplanation] = useState<AutoExplanation | null>(null);
  const [reportError, setReportError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [tab, setTab] = useState<"report" | "comparison" | "records">("report");
  const scrollArea = useRef<HTMLDivElement>(null);
  const request = { student_id: student, ...periods };
  const current = comparison && sameComparisonScope(comparison.periods, request) ? comparison : null;
  const hasData = Boolean(current && (current.baseline.length > 0 || current.current.length > 0));
  const sourceKey = [...current?.baseline ?? [], ...current?.current ?? []]
    .map((batch) => `${batch.id}/${batch.revision}/${batch.audio_asset?.id ?? "no-audio"}`).join(";");
  useEffect(() => { scrollArea.current?.scrollTo({ top: 0, behavior: "auto" }); }, [tab, student]);
  useEffect(() => {
    if (!active) return;
    let cancelled = false; setComparison(null); setError("");
    labelsApi.compare(request).then((value) => { if (!cancelled) setComparison(value); })
      .catch(() => { if (!cancelled) setError("状态记录暂时无法读取"); });
    return () => { cancelled = true; };
  }, [student, periods, active]);
  useEffect(() => {
    setExplanation(null); setReportError("");
    if (!active || !sourceKey) { setGenerating(false); return; }
    let cancelled = false; setGenerating(true);
    labelsApi.explain(classroom.id, request, initialPerspective).then((result) => {
      if (!cancelled) setExplanation(result);
    }).catch(() => { if (!cancelled) setReportError("报告暂时无法读取"); })
      .finally(() => { if (!cancelled) setGenerating(false); });
    return () => { cancelled = true; };
  }, [active, classroom.id, student, periods, initialPerspective, sourceKey]);
  return <div className={styles.detail}>
    <header className={styles.detailHeader}><h2>学生{Number(student.replace(/^student-/, ""))}
      <span className={common.badge}>{perspectives.find(([value]) => value === initialPerspective)?.[1]}</span></h2>
      <PreviewActions actions={tab === "comparison"
        ? [{ label: "选择时段", icon: "review" }, { label: "下载统计", icon: "download" }]
        : tab === "records" ? [{ label: "筛选声音", icon: "search" }, { label: "收藏片段", icon: "eye" }]
          : [{ label: "添加观察", icon: "plus" }, { label: "记录跟进", icon: "pen" }]} />
    </header>
    <nav className={styles.detailTabs} aria-label="学生信息内容">
      {([["report", "状态报告"], ["comparison", "变化统计"], ["records", "声音记录"]] as const)
        .map(([value, label]) => <button key={value} type="button" aria-pressed={tab === value}
          onClick={() => setTab(value)}>{label}</button>)}
    </nav>
    <div ref={scrollArea} className={styles.detailScroll} tabIndex={0} aria-label="学生信息内容区">
      {error && <p role="alert">{error}</p>}{!current && !error && <p role="status">记录加载中…</p>}
      {current && !hasData && <p>暂无记录</p>}
      <div hidden={tab !== "report"}>
        {generating && <p role="status">报告生成中…</p>}{reportError && <p role="alert">{reportError}</p>}
        {explanation && <AutomaticReport result={explanation} />}
      </div>
      {hasData && current && <div hidden={tab !== "comparison"}><ComparisonCharts comparison={current} /></div>}
      {hasData && <div hidden={tab !== "records"} className={styles.periods}>
        <LabelPeriod title="上周声音记录" batches={current?.baseline ?? []} active={active && tab === "records"}
          allowAudio={initialPerspective !== "teaching_director"} onSaved={() => undefined} />
        <LabelPeriod title="本周声音记录" batches={current?.current ?? []} active={active && tab === "records"}
          allowAudio={initialPerspective !== "teaching_director"} onSaved={() => undefined} />
      </div>}
    </div>
  </div>;
}


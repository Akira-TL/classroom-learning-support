"use client";

import { useEffect, useState } from "react";
import { labelsApi } from "../../lib/care/labels/api";
import { weekPeriods } from "../../lib/care/periods";
import type { RecipientExplanation } from "../../lib/care/labels/types";
import { AutomaticReport } from "./labels/explanation";
import { ParentWeekly } from "./parent-weekly";
import styles from "./care.module.css";

export function CareReader({ audience, studentId, active = true }: {
  audience: "student" | "parent"; studentId: string; active?: boolean;
}) {
  return audience === "parent" ? <ParentWeekly studentId={studentId} active={active} />
    : <StudentCareReader studentId={studentId} active={active} />;
}

function StudentCareReader({ studentId, active }: { studentId: string; active: boolean }) {
  const [result, setResult] = useState<RecipientExplanation | null>(null);
  const [error, setError] = useState("");
  const [periods] = useState(() => weekPeriods(new Date().toLocaleDateString("sv-SE")));
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setResult(null); setError("");
    labelsApi.mine({ student_id: studentId, ...periods }, "student").then((incoming) => {
      if (!cancelled && incoming.student_id === studentId && incoming.perspective === "student") setResult(incoming);
    }).catch(() => { if (!cancelled) setError("课堂记录暂时无法读取"); });
    return () => { cancelled = true; };
  }, [studentId, periods, active]);
  return <section className={`${styles.card} ${styles.reader}`} aria-label="课堂记录">
    <header className={styles.readerHeader}><h2>课堂记录</h2></header>
    <div className={styles.readerBody} tabIndex={0} aria-label="课堂状态报告内容">
      {!result && <p role="status">{error || "报告生成中…"}</p>}
      {result && <AutomaticReport result={result} />}
    </div>
  </section>;
}

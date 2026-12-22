"use client";

import { useEffect, useState } from "react";
import { familyWeeklyApi, familySoundNames, type FamilyWeeklyReport, type WeeklyRecord } from "../../lib/care/weekly";
import { AppIcon, type AppIconName } from "../chrome/icons";
import styles from "./parent-weekly.module.css";
import { PreviewActions } from "../presentation/actions";

function dateLabel(date: string) { return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`; }
function weekLabel(week: WeeklyRecord) { return `${dateLabel(week.start)}—${dateLabel(week.end)}`; }

function Trend({ title, history, value }: {
  title: string; history: WeeklyRecord[]; value: (record: WeeklyRecord) => number;
}) {
  const maximum = Math.max(1, ...history.map(value));
  return <section className={styles.trend} aria-label={`${title}四周变化`}>
    <h3>{title}</h3><div className={styles.bars}>
      {history.map((week, index) => <div key={week.start} className={styles.barColumn}
        aria-label={`${weekLabel(week)}，${title}${value(week)}次`}>
        <div className={styles.barPlot}><div className={styles.bar} data-current={index === history.length - 1}
          style={{ height: `${value(week) / maximum * 74}%` }}><strong>{value(week)}</strong></div></div>
        <time>{dateLabel(week.start)}</time>
      </div>)}
    </div>
  </section>;
}

const sections: readonly { key: keyof FamilyWeeklyReport["content"]; title: string; icon: AppIconName }[] = [
  { key: "overview", title: "近期变化", icon: "review" },
  { key: "expression", title: "课堂表达与参与", icon: "publishing" },
  { key: "wellbeing", title: "生活状态线索", icon: "classrooms" },
  { key: "support", title: "家庭沟通建议", icon: "parent" },
];

function SoundIcon({ kind }: { kind: string }) {
  const name: AppIconName = ["snoring", "sleeping"].includes(kind) ? "sleep"
    : ["pen_sound", "pen_drop"].includes(kind) ? "pen"
      : ["cough", "sneeze", "throat_clear"].includes(kind) ? "microphone" : "sound";
  return <AppIcon name={name} size={18} />;
}

export function ParentWeekly({ studentId, active }: { studentId: string; active: boolean }) {
  const [report, setReport] = useState<FamilyWeeklyReport | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setReport(null); setError("");
    familyWeeklyApi.report().then((result) => {
      if (cancelled) return;
      if (result.student_id !== studentId) { setError("无法读取孩子的周报"); return; }
      setReport(result);
    }).catch(() => { if (!cancelled) setError("周报暂时无法读取"); });
    return () => { cancelled = true; };
  }, [studentId, active]);
  const current = report?.history[report.history.length - 1];
  return <section className={styles.page} aria-label="家长课堂周报">
    <header className={styles.heading}>
      <h1>孩子的课堂周报</h1>
      <div className={styles.headingActions}>
        <PreviewActions
          actions={[
            { label: "下载周报", icon: "download" },
            { label: "记录家庭观察", icon: "pen" },
            { label: "联系班主任", icon: "parent" },
          ]}
        />
      </div>
      {current && <p><time>{weekLabel(current)}</time><span>学生{Number(studentId.replace("student-", ""))}</span></p>}
    </header>
    {!report && <div className={styles.loading} role="status">{error || "周报生成中…"}</div>}
    {report && current && <div className={styles.columns}>
      <div className={styles.historyPane} tabIndex={0} aria-label="近四周课堂记录">
        <article className={styles.card}><h2>近四周变化</h2>
          <Trend title="发言次数" history={report.history} value={(week) => week.voice.speech_count} />
          <Trend title="主动回答" history={report.history} value={(week) => week.voice.spontaneous_answers} />
          <Trend title="咳嗽" history={report.history}
            value={(week) => week.sounds.find((sound) => sound.kind === "cough")?.count ?? 0} />
        </article>
        <article className={styles.card}><h2>本周课堂记录</h2><div className={styles.soundGrid}>
          {current.sounds.map((sound) => <div className={styles.sound} key={sound.kind} data-kind={sound.kind}>
            <SoundIcon kind={sound.kind} /><span>{familySoundNames[sound.kind]}</span><strong>{sound.count}次</strong>
          </div>)}
        </div></article>
        <article className={styles.card}><h2>声音与用语</h2>
          {report.history.map((week) => <section className={styles.voice} key={week.start}>
            <h3>{weekLabel(week)}</h3>
            <p>音调 {week.voice.median_pitch_hz} Hz · 平均回应 {week.voice.response_delay_seconds} 秒</p>
            <p>{week.voice.tone}，{week.voice.volume}</p>
            <div className={styles.phrases}>
              {week.voice.typical_phrases.map((phrase) => <q key={phrase}>{phrase}</q>)}
            </div>
          </section>)}
        </article>
      </div>
      <article className={styles.reportPane} tabIndex={0} aria-label="详细家长报告">
        {sections.map((section) => <section className={styles.reportSection} key={section.key} data-kind={section.key}>
          <h2><span className={styles.sectionIcon}><AppIcon name={section.icon} size={23} /></span>{section.title}</h2>
          <p>{report.content[section.key]}</p>
        </section>)}
      </article>
    </div>}
  </section>;
}


"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Classroom, Question } from "../../../lib/types";
import type { Utterance } from "../../../lib/speech";
import { labelsApi } from "../../../lib/care/labels/api";
import { tagNames, type TagBatch, type TagValue } from "../../../lib/care/labels/types";
import { AudioPanel } from "../../audio-panel";
import { QuestionDiagram } from "../../diagrams/question";
import { Timeline } from "../timeline";
import { segmentKey, timeLabel, type WorkspaceView } from "../types";
import { NoiseAudio } from "./noise-audio";
import { PreviewActions } from "../../presentation/actions";
import styles from "./panel.module.css";

const tabs = [["overview", "课堂概览"], ["questions", "提问分析"], ["transcript", "课堂实录"]] as const;
type Noise = { batch: TagBatch; tag: TagValue };

function expression(text: string): string | undefined {
  const normalized = text.replace(/一/g, "1").replace(/二|两/g, "2").replace(/三/g, "3").replace(/四/g, "4")
    .replace(/五/g, "5").replace(/六/g, "6").replace(/七/g, "7").replace(/八/g, "8").replace(/九/g, "9")
    .replace(/加上|加|＋/g, "+").replace(/减去|减|－|−/g, "-")
    .replace(/根|个|手指头|手指|\s/g, "");
  return normalized.match(/\d+[+-]\d+/)?.[0];
}

function questionSources(question: Question, items: Utterance[]): Utterance[] {
  const formula = expression(question.text);
  const related = items.filter((item) => item.question_id === question.id
    || formula !== undefined && expression(item.teacher_text ?? item.upstream_text) === formula);
  return related.sort((a, b) => a.start_ms - b.start_ms);
}

export function ClassroomAnalysis({ classroom, items, current, selected, onSelect, onSaved, active, view,
  children }: {
  classroom: Classroom; items: Utterance[]; current?: Utterance; selected: string;
  onSelect: (item: Utterance) => void; onSaved: () => Promise<void>; active: boolean;
  view: WorkspaceView; sourceFocusVersion?: number; children?: ReactNode;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("questions");
  const [mobilePane, setMobilePane] = useState<"audio" | "analysis">("analysis");
  const [narrow, setNarrow] = useState(false);
  const [batches, setBatches] = useState<TagBatch[]>([]);
  const [noise, setNoise] = useState<Noise | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 1000px)");
    const update = () => setNarrow(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    labelsApi.list(classroom.id).then((records) => {
      if (!cancelled) setBatches(records.filter((item) => item.observed_on === classroom.date));
    }).catch(() => { if (!cancelled) setBatches([]); });
    return () => { cancelled = true; };
  }, [classroom.id, classroom.date, active]);
  const seen = new Set<string>();
  const noises = batches.flatMap((batch) => batch.tags.filter((tag) =>
    tag.category === "audible_event" && tag.count > 0)
    .map((tag) => ({ batch, tag }))).filter(({ batch, tag }) => {
      const key = `${batch.session_id}/${tag.tag_id}/${tag.start_ms}`;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).sort((a, b) => a.tag.start_ms - b.tag.start_ms);
  const question = classroom.questions.find((item) => item.id === current?.question_id) ?? classroom.questions[0];
  const formula = question ? expression(question.text) : undefined;
  const numbers = formula?.match(/^(\d+)([+-])(\d+)$/);
  const answer = numbers ? numbers[2] === "+" ? Number(numbers[1]) + Number(numbers[3])
    : Number(numbers[1]) - Number(numbers[3]) : null;
  const end = Math.max(1, ...items.map((item) => item.end_ms),
    ...batches.map((item) => item.captured_duration_ms ?? 0));
  const rows = [
    { name: "教师发言", values: items.filter((item) => item.source_ref === "teacher") },
    { name: "学生发言", values: items.filter((item) => item.student_alias || /^student-\d+$/.test(item.source_ref ?? "")) },
  ];
  const distribution = [
    { title: "加法", count: classroom.questions.filter((item) => expression(item.text)?.includes("+")).length },
    { title: "减法", count: classroom.questions.filter((item) => expression(item.text)?.includes("-")).length },
  ].filter((item) => item.count > 0);
  const phases = classroom.title.includes("手指") ? [
    { title: "课堂导入", start: 0, end: 8000, text: "师生问候后进入课堂，准备通过手指活动理解数量。" },
    { title: "手指加法", start: 8000, end: 90000, text: "围绕1＋1与1＋2，引导学生数手指、表达想法并尝试作答。" },
    { title: "手指减法", start: 90000, end, text: "从五根手指收起一根，讨论5－1的含义，再进行练习。" },
  ] : [
    { title: "课堂目标", start: 0, end, text: classroom.objective },
    { title: "课堂提问", start: 0, end, text: classroom.questions.map((item) => item.text).join("\n") },
  ];
  function selectSpeech(item: Utterance) { setNoise(null); onSelect(item); }
  const audioActive = active && view === "review" && (!narrow || mobilePane === "audio");
  return <div className={view === "review" ? styles.columns : styles.full} data-mobile-pane={mobilePane}>
    <div className={styles.mobileTabs} role="group" aria-label="选择课堂面板">
      <button type="button" aria-pressed={mobilePane === "audio"} onClick={() => setMobilePane("audio")}>音频与标注</button>
      <button type="button" aria-pressed={mobilePane === "analysis"}
        onClick={() => setMobilePane("analysis")}>课堂内容</button>
    </div>
    <div className={styles.left}>
      <section className={styles.media} aria-label="课堂录音">
        <div className={styles.slide}><h2>{classroom.title.replace(/\s*·\s*核验演示/g, "")}</h2>
          {numbers ? <div className={styles.equation}>{numbers[1]} {numbers[2] === "+" ? "+" : "−"} {numbers[3]}
            <span> = </span><strong>{answer}</strong></div>
            : question && <div className={styles.diagram}><QuestionDiagram question={question} /></div>}
        </div>
        <div className={styles.player}>{noise ? <NoiseAudio key={`${noise.batch.id}/${noise.tag.tag_id}`}
          batch={noise.batch} tag={noise.tag} active={audioActive} />
          : current && <AudioPanel classroomId={classroom.id} utterance={current}
            onSaved={onSaved} active={audioActive} />}</div>
      </section>
      <section className={styles.markers} aria-label="课堂时间标注"><h2>课堂时间标注</h2>
        <div className={styles.axis}>{Array.from({ length: 5 }, (_, index) =>
          <span key={index}>{timeLabel(end * index / 4)}</span>)}</div>
        {rows.map((row) => <div className={styles.markerRow} key={row.name}><span>{row.name}</span>
          <div className={styles.track}>{row.values.map((item) => <button type="button" key={segmentKey(item)}
            title={`${timeLabel(item.start_ms)} ${item.upstream_text}`}
            aria-label={`${row.name} ${timeLabel(item.start_ms)}`}
            aria-pressed={!noise && selected === segmentKey(item)} onClick={() => selectSpeech(item)}
            style={{ left: `${item.start_ms / end * 100}%`,
              width: `${Math.max(.7, (item.end_ms - item.start_ms) / end * 100)}%` }} />)}
          </div></div>)}
        {(["cough", "pen_sound", "snoring"] as const).map((label) => <div className={styles.markerRow} key={label}>
          <span>{label === "pen_sound" ? "按笔声" : tagNames[label]}</span>
          <div className={`${styles.track} ${styles.noiseTrack}`}>
            {noises.filter((item) => item.tag.label === label).map((item) =>
              <button key={`${item.batch.id}/${item.tag.tag_id}`} type="button"
              aria-label={`${tagNames[label]} ${timeLabel(item.tag.start_ms)}`} onClick={() => setNoise(item)}
              style={{ left: `${item.tag.start_ms / end * 100}%`,
                width: `${Math.max(.8, (item.tag.end_ms - item.tag.start_ms) / end * 100)}%` }} />)}
          </div></div>)}
        <div className={styles.noiseEvents} aria-label="学生非语音声音">{noises.map((item) =>
          <button type="button" key={`${item.batch.id}/${item.tag.tag_id}`} onClick={() => setNoise(item)}>
            <time>{timeLabel(item.tag.start_ms)}</time><span>{item.tag.original_label.replace(/[。.]$/, "")}</span>
            <span>学生{Number(item.batch.student_id.replace("student-", ""))}</span></button>)}</div>
      </section>
    </div>
    <div className={styles.right}><div className={styles.analysisPane}>
      <div className={styles.tabs} role="tablist" aria-label="课堂分析内容">
        {tabs.map(([value, label]) => <button key={value} type="button" role="tab" id={`analysis-tab-${value}`}
          aria-selected={tab === value} aria-controls={`analysis-${value}`}
          onClick={() => setTab(value)}>{label}</button>)}
      </div>
      <section role="tabpanel" id="analysis-overview" aria-labelledby="analysis-tab-overview"
        hidden={tab !== "overview"} className={styles.content}>
        <div className={styles.actionRow}><PreviewActions actions={[{ label: "导出课堂报告", icon: "download" },
          { label: "添加笔记", icon: "pen" }]} /></div>
        <div className={styles.stats}><p><strong>{items.length}</strong>课堂发言</p>
          <p><strong>{classroom.questions.length}</strong>课堂提问</p><p><strong>{noises.length}</strong>非语音声音</p></div>
        {phases.map((phase, index) => <article key={phase.title} className={styles.outline}>
          <h2><span>{index + 1}</span>{phase.title}<time>{timeLabel(phase.start)}</time></h2>
          <p>{phase.text}</p>
          <div className={styles.phaseTrack}>
            <span style={{ width: `${(phase.end - phase.start) / end * 100}%` }} />
          </div>
          <button type="button" onClick={() => {
            const entry = items.find((item) => item.start_ms >= phase.start);
            if (entry) selectSpeech(entry);
          }}>{timeLabel(phase.start)}</button><time className={styles.phaseEnd}>{timeLabel(phase.end)}</time>
        </article>)}
      </section>
      <section role="tabpanel" id="analysis-questions" aria-labelledby="analysis-tab-questions"
        hidden={tab !== "questions"} className={styles.content}>
                <div className={styles.actionRow}><h2 className={styles.questionHeading}>提问分布</h2>
          <PreviewActions actions={[{ label: "筛选提问", icon: "search" }, { label: "导出提问", icon: "download" }]} /></div>
        {distribution.length > 0 && <div className={styles.distribution}>{distribution.map((group, index) =>
          <div key={group.title}><div className={styles.distributionPlot}><span data-kind={index}
            style={{ height: `${group.count / Math.max(1, ...distribution.map((item) => item.count)) * 80}%` }}>
            <strong>{group.count}</strong></span></div><p>{group.title}</p></div>)}</div>}
        <h2 className={styles.questionHeading}>课堂提问 <span>{classroom.questions.length}</span></h2>
        {classroom.questions.map((item) => {
          const related = questionSources(item, items);
          return <details key={item.id} className={styles.question}>
            <summary><span><strong>{item.text}</strong>
              {related[0] && <time>{timeLabel(related[0].start_ms)}</time>}</span>
              <span className={styles.chevron}>›</span></summary>
            <div className={styles.questionBody}><h3>答案</h3><p>{item.reference_answer}</p>
              {related.map((entry) => <button type="button" key={segmentKey(entry)} onClick={() => {
                selectSpeech(entry); setTab("transcript");
              }}><time>{timeLabel(entry.start_ms)}</time>{entry.teacher_text ?? entry.upstream_text}</button>)}
            </div>
          </details>;
        })}
      </section>
      <section role="tabpanel" id="analysis-transcript" aria-labelledby="analysis-tab-transcript"
        hidden={tab !== "transcript"} className={styles.content}>
        <div className={styles.actionRow}>
          <PreviewActions
            actions={[
              { label: "搜索发言", icon: "search" },
              { label: "发言人", icon: "user" },
              { label: "导出实录", icon: "download" },
            ]}
          />
        </div>
        <Timeline
          classroom={classroom}
          items={items}
          selected={selected}
          onSelect={selectSpeech}
          onSaved={onSaved}
          active={active && tab === "transcript"} showPlayback={false} />
      </section>
    </div>{view !== "review" && children}</div>
  </div>;
}


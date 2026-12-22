import type { AutoExplanation, RecipientExplanation } from "../../../lib/care/labels/types";
import { ReportCards } from "../reports/cards";
import styles from "./labels.module.css";

export function AutomaticReport({ result }: { result: AutoExplanation | RecipientExplanation }) {
  if (result.perspective === "parent") return <article className={`${styles.report} ${styles.parentBrief}`}>
    <h2>给家长的提醒</h2><p>{result.content.summary}</p><p>{result.content.followup}</p></article>;
  return <div aria-label="课堂状态报告"><ReportCards parts={[
    { title: "课堂状态", icon: "review", body: result.content.summary },
    { title: "近期变化", icon: "sound", body: result.content.change_explanation },
    { title: result.perspective === "head_teacher" ? "跟进建议" : "支持建议", icon: "teaching",
      body: <><p>{result.content.followup}</p><ul>{result.content.followup_questions.map((question) =>
        <li key={question}>{question}</li>)}</ul></> },
  ]} /></div>;
}

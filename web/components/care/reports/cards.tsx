import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "../../chrome/icons";
import styles from "./reports.module.css";

export type ReportPart = { title: string; icon: AppIconName; body: ReactNode };
export function ReportCards({ parts }: { parts: readonly ReportPart[] }) {
  return <div className={styles.cards}>{parts.map((part, index) => <section key={part.title}
    className={styles.card} data-tone={index % 3}>
    <h3><span><AppIcon name={part.icon} size={23} /></span>{part.title}</h3>
    <div className={styles.body}>{typeof part.body === "string" ? <p>{part.body}</p> : part.body}</div>
  </section>)}</div>;
}

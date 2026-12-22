import type { TagComparison } from "../../../lib/care/labels/types";
import { tagNames } from "../../../lib/care/labels/types";
import styles from "./comparison.module.css";

export function ComparisonCharts({ comparison }: { comparison: TagComparison }) {
  const visible = comparison.summaries.filter((item) => item.baseline_count !== 0 || item.current_count !== 0);
  return <section className={styles.page} aria-label="两期状态比较">
    <header className={styles.legend}>
      <span>上周 {comparison.periods.baseline_start}—{comparison.periods.baseline_end}</span>
      <span>本周 {comparison.periods.current_start}—{comparison.periods.current_end}</span></header>
    <div className={styles.grid}>{visible.map((item) => {
      const maximum = Math.max(1, item.baseline_count ?? 0, item.current_count ?? 0);
      return <article className={styles.card} key={item.label}><h3>{tagNames[item.label]}</h3>
        <div className={styles.chart}>
          {[item.baseline_count, item.current_count].map((count, index) => <div className={styles.column} key={index}>
            <div className={styles.plot}><div className={styles.bar} data-current={index === 1}
              style={{ height: `${(count ?? 0) / maximum * 75}%` }}><strong>{count ?? "—"}</strong></div></div>
            <span>{index === 0 ? "上周" : "本周"}</span></div>)}
        </div><div className={styles.numbers}><strong>{item.baseline_count ?? "—"}</strong><span>→</span>
          <strong>{item.current_count ?? "—"}</strong><small>次</small></div>
      </article>;
    })}</div>
  </section>;
}

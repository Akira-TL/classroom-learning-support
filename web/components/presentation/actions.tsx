import { AppIcon, type AppIconName } from "../chrome/icons";
import styles from "./actions.module.css";

export type VisualAction = { label: string; icon: AppIconName };
export function PreviewActions({ actions }: { actions: readonly VisualAction[] }) {
  return <div className={styles.actions}>{actions.map((action) => <button key={action.label} type="button" disabled>
    <AppIcon name={action.icon} size={17} />{action.label}
  </button>)}</div>;
}

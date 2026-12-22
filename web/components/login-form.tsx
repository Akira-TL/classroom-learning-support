"use client";

import type { DemoRole } from "../lib/types";
import { AppIcon } from "./chrome/icons";
import { demoRoleNames } from "./chrome/roles";
import styles from "./chrome/login.module.css";

const entries = [
  { role: "teacher", icon: "teaching" },
  { role: "head_teacher", icon: "classrooms" },
  { role: "parent", icon: "parent" },
  { role: "teaching_director", icon: "admin" },
] as const;

export function LoginForm({ busy, onLogin }: {
  busy: boolean; onLogin: (role: DemoRole, studentId?: string) => Promise<void>;
}) {
  return <section className={styles.card} aria-label="选择演示角色">
    <h2>选择身份</h2>
    <div className={styles.roles}>
      {entries.map((entry) => <button type="button" key={entry.role} disabled={busy}
        onClick={() => void onLogin(entry.role)}>
        <AppIcon name={entry.icon} size={25} /><strong>{demoRoleNames[entry.role]}</strong>
      </button>)}
    </div>
  </section>;
}

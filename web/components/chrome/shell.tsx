"use client";

import type { ReactNode } from "react";
import type { User } from "../../lib/types";
import { AppIcon, type AppIconName } from "./icons";
import { sessionRoleName } from "./roles";
import "./shell.css";

interface NavigationItem {
  view: string;
  label: string;
  icon: AppIconName;
}

const teacherNavigation: NavigationItem[] = [
  { view: "classrooms", label: "课堂库", icon: "classrooms" },
  { view: "review", label: "课堂分析", icon: "review" },
  { view: "care", label: "课堂详情", icon: "parent" },
];

const roleNavigation: Record<Exclude<User["role"], "teacher">, NavigationItem> = {
  student: { view: "student", label: "我的学习反馈", icon: "student" },
  parent: { view: "parent", label: "孩子的学习反馈", icon: "parent" },
  admin: { view: "admin", label: "教学支持汇总", icon: "admin" },
};

export interface ShellProps {
  user: User | null;
  activeView: string;
  onNavigate: (view: string) => void;
  children: ReactNode;
  actions?: ReactNode;
  classroomTitle?: string;
}

export function Shell({ user, activeView, onNavigate, children, actions, classroomTitle }: ShellProps) {
  const classroomWorkspace = (user?.role === "teacher" || user?.role === "admin")
    && ["review", "teaching", "publishing", "care"].includes(activeView);
  const navigation = user
    ? user.role === "teacher" ? teacherNavigation : user.role === "admin"
      ? teacherNavigation.filter((item) => item.view !== "review") : [roleNavigation[user.role]]
    : [];

  return (
    <div className={`shell-grid${user ? "" : " shell-signed-out"}${user?.role === "parent" ? " shell-parent" : ""}`}>
      <a className="skip-link" href="#app-main-content">跳转到主要内容</a>
      <header className="app-header">
        <div className="app-brand">
          <span className="brand-mark"><AppIcon name="teaching" size={22} /></span>
          <span>课堂学习支持</span>
        </div>
        {classroomWorkspace && classroomTitle && <span className="header-classroom-title">
          {classroomTitle.replace(/\s*·\s*核验演示/g, "")}</span>}
        <div className="header-context">
          {user && <span className="header-user" title={user.id}>
            <AppIcon name="user" size={18} />{sessionRoleName(user)}
          </span>}
          {actions && <div className="header-actions">{actions}</div>}
        </div>
      </header>
      {user && user.role !== "parent" && <aside className="app-rail">
        <nav className="rail-navigation" aria-label="主要功能">
          {navigation.map((item) => <button
            key={item.view}
            type="button"
            className={`rail-item${activeView === item.view ? " is-active" : ""}`}
            aria-current={activeView === item.view ? "page" : undefined}
            disabled={(user.role === "teacher" || user.role === "admin")
              && item.view !== "classrooms" && !classroomTitle}
            onClick={() => onNavigate(item.view)}
          >
            <AppIcon name={item.icon} /><span>{item.label}</span>
          </button>)}
        </nav>
      </aside>}
      <main id="app-main-content" className="app-content" tabIndex={-1}>{children}</main>
    </div>
  );
}

"use client";

import type { Classroom, ClassroomContent, DemoRole } from "../../lib/types";
import { AppIcon } from "../chrome/icons";
import { SpeechPanel } from "../speech-panel";
import { CarePanel } from "../care/panel";
import "./teacher-home.css";

interface Props {
  displayRole?: DemoRole;
  view: string; onView: (view: string) => void; classrooms: Classroom[];
  selected: Classroom | null; formOpen: boolean; formKey: number; busy: boolean;
  onOpen: (id: string) => Promise<void>; onForm: (classroom: Classroom | null) => void;
  onSave: (content: ClassroomContent, key: string) => Promise<void>;
  onCancel: () => void; onRefresh: () => Promise<void>; onRemoved: (id: string) => Promise<void>;
}

export function TeacherHome(props: Props) {
  const { view, selected, busy } = props;
  return <div className={`teacher-pages teacher-view-${view}`}>
    <section hidden={view !== "classrooms"} aria-label="课堂管理" className="classroom-catalog">
      <header className="catalog-heading"><h1>课堂库</h1></header>
      <div className="classroom-cards">{props.classrooms.map((item) => <article className="surface-card" key={item.id}>
        <div className="catalog-card-top"><span className="badge badge-blue">课堂</span><time>{item.date}</time></div>
        <h2>{item.title.replace(/\s*·\s*核验演示/g, "")}</h2><p>{item.objective}</p>
        <p className="muted">{item.students.length} 位学生 · {item.questions.length} 道题目</p>
        <button className="button-primary" disabled={busy} onClick={() => void props.onOpen(item.id)}>
          进入课堂<AppIcon name="next" size={17} /></button>
      </article>)}</div>
    </section>
    <section hidden={view !== "care"} aria-label="课堂详情工作区">
      {selected && <CarePanel key={selected.id} classroom={selected} active={view === "care"}
        initialPerspective={props.displayRole === "head_teacher" ? "head_teacher" : "teacher"} />}
    </section>
    <section hidden={view !== "review"} aria-label="课堂分析工作区">
      {selected && <SpeechPanel key={selected.id} classroom={selected} active={view === "review"} />}
    </section>
  </div>;
}

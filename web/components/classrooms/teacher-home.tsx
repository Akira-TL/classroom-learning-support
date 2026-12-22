"use client";
import { useState } from "react";
import type { Classroom, ClassroomContent, DemoRole } from "../../lib/types";
import { isVideoClassroom, videoEvents, videoSpeakingStudents } from "../../lib/demo/video";
import { AppIcon } from "../chrome/icons";
import { SpeechPanel } from "../speech-panel";
import { CarePanel } from "../care/panel";
import { QuestionDiagram } from "../diagrams/question";
import { PreviewActions } from "../presentation/actions";
import { VideoDrop } from "./video/drop";
import { VideoLesson } from "./video/lesson";
import "./teacher-home.css";

interface Props {
  displayRole?: DemoRole; view: string; onView: (view: string) => void; classrooms: Classroom[];
  selected: Classroom | null; formOpen: boolean; formKey: number; busy: boolean;
  onOpen: (id: string) => Promise<void>; onForm: (classroom: Classroom | null) => void;
  onSave: (content: ClassroomContent, key: string) => Promise<void>;
  onCancel: () => void; onRefresh: () => Promise<void>; onRemoved: (id: string) => Promise<void>;
  videoFile: File | null; onVideoFile: (file: File) => Promise<void>;
}
export function TeacherHome(props: Props) {
  const { view, selected, busy } = props;
  const [search, setSearch] = useState("");

  function receive(file: File) {
    void props.onVideoFile(file);

  }
  return <div className={`teacher-pages teacher-view-${view}`}>
    <section hidden={view !== "classrooms"} aria-label="课堂管理" className="classroom-catalog">
      <header className="catalog-heading"><h1>课堂库</h1>
        <label className="catalog-search"><AppIcon name="search" size={20} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索课堂"
            aria-label="搜索课堂"
          />
          </label>
        <PreviewActions actions={[{ label: "筛选", icon: "search" }]} />
      </header>
      <VideoDrop file={props.videoFile} onFile={receive} />
      <div className="classroom-cards">{props.classrooms.filter((item) => item.title.includes(search))
        .map((item) => <article className="surface-card catalog-card" key={item.id}>
          <div className={`lesson-thumbnail${isVideoClassroom(item) ? " lesson-video" : ""}`}>
            {isVideoClassroom(item) ? <AppIcon name="play" size={48} /> : item.title.includes("手指")
              ? <span>1 + 1 = <strong>2</strong></span>
              : item.questions[0] && <QuestionDiagram question={item.questions[0]} />}
          </div><div className="catalog-copy"><h2>{item.title.replace(/\s*·\s*核验演示/g, "")}</h2>
            <p><time>{item.date}</time></p><p className="muted">{item.students.length} 位学生 ·
              {isVideoClassroom(item)
                ? `${videoEvents.length} 条标注 · ${videoSpeakingStudents.length} 人发言`
                : `${item.questions.length} 道提问`}</p>
          </div><div className="catalog-card-actions">
            <button className="button-primary" disabled={busy} onClick={() => void props.onOpen(item.id)}>
              <AppIcon name="play" size={17} />进入课堂</button>
            <PreviewActions actions={[{ label: "收藏", icon: "eye" }]} />
          </div>
        </article>)}</div>
    </section>
    <section hidden={view !== "care"} aria-label="课堂详情工作区">
      {selected && <CarePanel key={selected.id} classroom={selected} active={view === "care"}
        initialPerspective={props.displayRole === "head_teacher" ? "head_teacher" : "teacher"} />}
    </section>
    <section hidden={view !== "review"} aria-label="课堂分析工作区">
      {selected && (isVideoClassroom(selected)
        ? <VideoLesson key={selected.id} classroom={selected} file={props.videoFile} onFile={props.onVideoFile}
          active={view === "review"} headTeacher={props.displayRole === "head_teacher"} />
        : <SpeechPanel key={selected.id} classroom={selected} active={view === "review"} />)}
    </section>
  </div>;
}



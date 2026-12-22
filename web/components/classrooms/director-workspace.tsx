"use client";

import { useEffect, useState } from "react";
import { staffApi, type StaffLesson } from "../../lib/care/classroom";
import { WholeClassPanel } from "../care/whole-class";
import "./teacher-home.css";

export function DirectorWorkspace({ view, onView, onTitle }: {
  view: string; onView: (view: string) => void; onTitle: (title: string) => void;
}) {
  const [lessons, setLessons] = useState<StaffLesson[]>([]);
  const [selected, setSelected] = useState<StaffLesson | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    staffApi.lessons().then((records) => { if (!cancelled) setLessons(records); })
      .catch((failure: unknown) => {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "课堂读取失败");
      });
    return () => { cancelled = true; };
  }, []);
  return <div className="teacher-pages"><section hidden={view !== "classrooms"} className="classroom-catalog">
    <header className="catalog-heading"><h1>课堂库</h1></header>{error && <p role="alert">{error}</p>}
    <div className="classroom-cards">{lessons.map((lesson) => <article key={lesson.id} className="surface-card">
      <time>{lesson.date}</time><h2>{lesson.title.replace(/\s*·\s*核验演示/g, "")}</h2><p>{lesson.question_count} 道题目</p>
      <button type="button" className="button-primary" onClick={() => {
        setSelected(lesson); onTitle(lesson.title); onView("care");
      }}>进入课堂</button></article>)}</div></section>
    <section hidden={view !== "care"}>{selected && <WholeClassPanel classroomId={selected.id}
      perspective="teaching_director" active={view === "care"} />}</section>
  </div>;
}

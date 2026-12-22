"use client";

import { useEffect, useRef, useState } from "react";
import { LoginForm } from "../components/login-form";
import { TeacherHome } from "../components/classrooms/teacher-home";
import { Shell } from "../components/chrome/shell";
import { AppIcon } from "../components/chrome/icons";
import { DirectorWorkspace } from "../components/classrooms/director-workspace";
import { CareReader } from "../components/care/reader";
import { selectionAfterRemoval } from "../lib/deletion/attempts";
import { ApiError, api } from "../lib/api";
import { isVideoClassroom } from "../lib/demo/video";
import type { Classroom, ClassroomContent, DemoRole, User } from "../lib/types";

export default function Home() {
  const [view, setView] = useState("classrooms");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const videoRequest = useRef(0);
  const [directorTitle, setDirectorTitle] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const authScope = useRef({ userId: user?.id ?? null, generation: 0 });
  if (authScope.current.userId !== (user?.id ?? null)) {
    authScope.current = { userId: user?.id ?? null, generation: authScope.current.generation + 1 };
  }
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [{ selected, formOpen }, setSelection] = useState<{ selected: Classroom | null; formOpen: boolean }>({
    selected: null, formOpen: false,
  });
  const setSelected = (value: Classroom | null) => setSelection((previous) => ({ ...previous, selected: value }));
  const setFormOpen = (value: boolean) => setSelection((previous) => ({ ...previous, formOpen: value }));
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function navigateView(nextView: string) {
    setView(nextView);
  }

  function report(failure: unknown) {
    if (failure instanceof ApiError && failure.status === 401) {
      setUser(null); setClassrooms([]); setSelected(null); setFormOpen(false);
    }
    setError(failure instanceof Error ? failure.message : "操作失败");
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const current = await api.me();
        const list = current.role === "teacher" ? await api.classrooms() : [];
        if (active) { setUser(current); setClassrooms(list); }
      } catch (failure) {
        if (active && !(failure instanceof ApiError && failure.status === 401)) report(failure);
      } finally { if (active) setBusy(false); }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function perform(action: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (failure) { report(failure); } finally { setBusy(false); }
  }

  async function openVideo(file: File) {
    const request = ++videoRequest.current;
    const generation = authScope.current.generation;
    setVideoFile(file);
    await perform(async () => {
      const list = await api.classrooms();
      if (request !== videoRequest.current || generation !== authScope.current.generation) return;
      const classroom = list.find(isVideoClassroom);
      if (!classroom) throw new Error("课堂实录暂时无法打开");
      const incoming = await api.classroom(classroom.id);
      if (request !== videoRequest.current || generation !== authScope.current.generation) return;
      setClassrooms(list); setSelected(incoming); setFormOpen(false); setView("review");
    });
  }

  async function login(role: DemoRole, studentId?: string) {
    await perform(async () => {
      const current = await api.demoLogin(role, studentId);
      setVideoFile(null);
      setUser(current); setSelected(null); setFormOpen(false); setView("classrooms");
      setClassrooms(current.role === "teacher" ? await api.classrooms() : []);
      setNotice("已进入所选演示角色。");
    });
  }

  async function save(content: ClassroomContent, key: string) {
    await perform(async () => {
      const saved = selected
        ? await api.update(selected.id, content, selected.revision)
        : await api.create(content, key);
      setSelected(saved); setFormOpen(false); setView("review");
      setClassrooms(await api.classrooms());
      setNotice(`课堂已保存，版本 ${saved.revision}。`);
    });
  }

  function openForm(classroom: Classroom | null) {
    setSelected(classroom); setFormOpen(true); setView("classrooms"); setFormKey((value) => value + 1);
  }

  async function removed(deletedClassroomId: string) {
    const generation = authScope.current.generation;
    setSelection((previous) => selectionAfterRemoval(previous, deletedClassroomId));
    const updated = await api.classrooms();
    if (authScope.current.generation !== generation) return;
    setClassrooms(updated);
    setNotice("课堂已移除，受控入口已关闭；清除任务结果请在删除区域查看。");
  }

  return <Shell user={user}
    activeView={user?.role === "teacher" || user?.role === "admin" ? view : user?.role ?? "classrooms"}
    classroomTitle={user?.role === "admin" ? directorTitle : selected?.title}
    onNavigate={navigateView} actions={user && <>
      <button disabled={busy} onClick={() => void perform(async () => {
        await api.logout(); setVideoFile(null); setUser(null); setClassrooms([]); setSelected(null); setFormOpen(false);
        setView("classrooms"); setNotice("已退出，可重新选择角色。");
      })}><AppIcon name="signOut" size={17} />退出</button>
    </>}>
    {error && <p role="alert">{error}</p>}
    <p className="app-status" role="status" aria-live="polite">{busy ? "加载中…" : ""}</p>
    <div className="page-stage">
    {!user ? <div className="login-layout"><div className="login-intro">
      <h1>走进课堂，<br />看见每一位学生。</h1>
    </div><LoginForm busy={busy} onLogin={login} /></div>
      : user.role === "student" || user.role === "parent" ? <section className="recipient-workspace">
        <div className="recipient-pane">
          <CareReader key={`care-${user.id}`} audience={user.role} studentId={user.student_id ?? ""}
            active />
        </div>
      </section>
          : user.role === "admin" ? <DirectorWorkspace key={user.id} view={view}
            onView={navigateView} onTitle={setDirectorTitle} />
            : <TeacherHome key={`${user.id}/${user.display_role ?? user.role}`} displayRole={user.display_role}
              view={view} onView={navigateView} classrooms={classrooms} videoFile={videoFile} onVideoFile={openVideo}
              selected={selected} formOpen={formOpen} formKey={formKey} busy={busy}
              onForm={openForm} onSave={save} onCancel={() => setFormOpen(false)} onRemoved={removed}
              onRefresh={() => perform(async () => {
                setClassrooms(await api.classrooms()); setNotice("课堂列表已重新读取。");
              })} onOpen={(id) => perform(async () => {
                setSelected(await api.classroom(id)); setFormOpen(false); setView("review");
              })} />}
    </div>
  </Shell>;
}




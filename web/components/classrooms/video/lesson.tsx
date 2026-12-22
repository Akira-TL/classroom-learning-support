"use client";
import { useEffect, useRef, useState } from "react";
import type { Classroom } from "../../../lib/types";
import { videoEvents, videoTime, videoSpeakingStudents, type VideoEvent } from "../../../lib/demo/video";
import { VideoDrop } from "./drop";
import { WholeClassPanel } from "../../care/whole-class";
import { PreviewActions } from "../../presentation/actions";
import { AppIcon } from "../../chrome/icons";
import styles from "./video.module.css";

export function VideoLesson({ classroom, file, onFile, active, headTeacher }: {
  classroom: Classroom; file: File | null; onFile: (file: File) => void; active: boolean; headTeacher: boolean;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState("");
  const [duration, setDuration] = useState(65000);
  const [time, setTime] = useState(0);
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState<"events" | "overview">("events");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!file) { setUrl(""); return; }
    const next = URL.createObjectURL(file);
    setUrl(next); setTime(0); setSelected(""); setError("");
    return () => URL.revokeObjectURL(next);
  }, [file]);
  useEffect(() => { if (!active) player.current?.pause(); }, [active]);
  function select(event: VideoEvent) {
    setSelected(event.id);
    const video = player.current;
    if (!video || !url) return;
    video.currentTime = Math.min(event.start / 1000, Number.isFinite(video.duration) ? video.duration : Infinity);
    void video.play().catch(() => setError("视频暂时无法播放"));
  }
  const labels = [...new Set(videoEvents.map((event) => event.label))];
  return <div className={styles.stage}>
    <div className={styles.left}>
      <section className={styles.media}><h2>课堂视频</h2><div className={styles.screen}>
        {url ? <video ref={player} controls playsInline preload="metadata" src={url} aria-label="课堂实录视频"
          onLoadedMetadata={() => { if (player.current) setDuration(player.current.duration * 1000); }}
          onTimeUpdate={() => {
            const next = (player.current?.currentTime ?? 0) * 1000; setTime(next);
            const event = videoEvents.find((item) => next >= item.start && next <= (item.end ?? item.start + 150));
            if (event) setSelected(event.id);
          }} onError={() => setError("视频格式无法播放")} />
          : <VideoDrop file={file} onFile={onFile} />}
      </div>{error && <p role="alert">{error}</p>}</section>
      <section className={styles.markers}>
        <header>
          <h2>声音事件时间线</h2>
          <time>{videoTime(time)} / {videoTime(Math.round(duration / 1000) * 1000)}</time></header>
        <div className={styles.axis}>
          {[0, 1, 2, 3, 4].map((tick) => (
            <span key={tick}>{videoTime(Math.round(duration * tick / 4000) * 1000)}</span>
          ))}
        </div>
        {labels.map((label) => <div key={label} className={styles.trackRow}><span>{label}</span>
          <div className={styles.track}>{videoEvents.filter((event) => event.label === label).map((event) =>
            <button key={event.id} type="button" aria-label={`${event.label} ${videoTime(event.start, true)}`}
              aria-pressed={selected === event.id} onClick={() => select(event)}
              style={{ left: `${event.start / duration * 100}%`,
                width: `${Math.max(.8, ((event.end ?? event.start) - event.start) / duration * 100)}%` }} />)}</div>
        </div>)}
      </section>
    </div>
    <section className={styles.right}><nav className={styles.tabs} aria-label="视频课堂内容">
      <button type="button" aria-pressed={tab === "overview"} onClick={() => setTab("overview")}>课堂概览</button>
      <button type="button" aria-pressed={tab === "events"} onClick={() => setTab("events")}>声音记录</button>
    </nav>
      <div className={styles.events} hidden={tab !== "events"}>
        <header>
          <h2>声音记录 <small>{videoEvents.length} 条标注 · {videoSpeakingStudents.length} 人发言</small></h2>
        <PreviewActions actions={[{ label: "收藏片段", icon: "eye" }, { label: "添加笔记", icon: "pen" },
          { label: "导出记录", icon: "download" }]} /></header>
        <div className={styles.rows}>{videoEvents.map((event) => <button key={event.id} type="button"
          aria-pressed={selected === event.id} onClick={() => select(event)} className={styles.event}>
          <time>{videoTime(event.start, true)}</time><AppIcon name="sound" size={21} />
          <span><strong>{event.label}</strong><small>{event.actor}
            {event.end !== null
              ? ` · ${videoTime(event.start, true)}—${videoTime(event.end, true)}`
              : ""}</small></span>
          <AppIcon name="play" size={19} /></button>)}</div>
      </div>
      <div className={styles.overview} hidden={tab !== "overview"}><WholeClassPanel classroomId={classroom.id}
        perspective={headTeacher ? "head_teacher" : "teacher"} active={active && tab === "overview"} /></div>
    </section>
  </div>;
}



"use client";
import { useRef, useState } from "react";
import { AppIcon } from "../../chrome/icons";
import styles from "./video.module.css";

export function VideoDrop({ file, onFile }: { file: File | null; onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  function receive(incoming?: File) {
    setDragging(false);
    if (!incoming) return;
    if ((!incoming.type.startsWith("video/") && !/\.(mp4|webm|mov|m4v)$/i.test(incoming.name)) || !incoming.size) {
      setError("请选择视频文件"); return;
    }
    setError(""); onFile(incoming);
  }
  return <div className={styles.drop} data-dragging={dragging}
    onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDragging(true); }}
    onDragLeave={() => setDragging(false)}
    onDrop={(event) => {
      event.preventDefault();
      receive(event.dataTransfer.files[0]);
    }}>
    <div><AppIcon name="upload" size={30} /><strong>{file?.name ?? "拖入课堂视频"}</strong></div>
    <button
      type="button"
      onClick={() => {
        if (input.current) {
          input.current.value = "";
          input.current.click();
        }
      }}>选择视频</button>
    <input ref={input} type="file" accept="video/*,.mp4,.m4v,.mov,.webm" aria-label="选择课堂视频"
      onChange={(event) => receive(event.target.files?.[0])} />
    {error && <p role="alert">{error}</p>}
  </div>;
}


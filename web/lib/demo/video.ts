import type { Classroom } from "../types";
export const isVideoClassroom = (classroom: Classroom) => classroom.source === "课堂视频与声音事件标注";
export type VideoEvent = { id: string; start: number; end: number | null; label: string; actor: string;
  origin: "provided" | "demonstration" };
export const videoEvents: readonly VideoEvent[] = ([
  { id: "v01", start: 1060, end: null, label: "老师声音", actor: "教师", origin: "provided" },
  { id: "v02", start: 13270, end: 14010, label: "衣服摩擦声", actor: "学生5", origin: "provided" },
  { id: "v03", start: 28080, end: 29020, label: "衣服摩擦声", actor: "学生8", origin: "provided" },
  { id: "v04", start: 30040, end: 31060, label: "拖拉凳子声", actor: "学生7", origin: "provided" },
  { id: "v05", start: 33010, end: 35260, label: "低声私语", actor: "学生17、学生23", origin: "provided" },
  { id: "v06", start: 38010, end: 38210, label: "笔掉落声", actor: "学生9", origin: "provided" },
  { id: "v07", start: 41200, end: 43280, label: "咳嗽声", actor: "学生2", origin: "provided" },
  { id: "v08", start: 47130, end: 48270, label: "拖拉凳子声", actor: "学生7", origin: "provided" },
  { id: "v09", start: 54040, end: 56240, label: "笑声", actor: "学生18", origin: "provided" },
  { id: "v10", start: 57260, end: 60000, label: "拍桌声", actor: "学生20", origin: "provided" },
  { id: "m01", start: 7000, end: 8300, label: "翻书声", actor: "学生5", origin: "demonstration" },
  { id: "m02", start: 17500, end: 19000, label: "按笔声", actor: "学生12", origin: "demonstration" },
  { id: "m03", start: 22100, end: 22800, label: "清嗓声", actor: "学生11", origin: "demonstration" },
  { id: "m04", start: 44300, end: 45500, label: "低声私语", actor: "学生23", origin: "demonstration" },
  { id: "m05", start: 62200, end: 63100, label: "拖拉凳子声", actor: "学生16", origin: "demonstration" },
  { id: "m06", start: 9200, end: 10600, label: "学生回应", actor: "学生4", origin: "demonstration" },
  { id: "m07", start: 21300, end: 22800, label: "学生回应", actor: "学生8", origin: "demonstration" },
  { id: "m08", start: 35800, end: 37400, label: "学生回应", actor: "学生13", origin: "demonstration" },
  { id: "m09", start: 50200, end: 52100, label: "学生回应", actor: "学生21", origin: "demonstration" },
] satisfies VideoEvent[]).sort((a, b) => a.start - b.start);
export function videoTime(ms: number, precise = false) {
  const minutes = Math.floor(ms / 60000).toString().padStart(2, "0");
  const seconds = Math.floor(ms / 1000 % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}${precise ? `.${Math.floor(ms % 1000).toString().padStart(3, "0")}` : ""}`;
}


export const videoSpeakingStudents = [4, 8, 13, 17, 21, 23] as const;


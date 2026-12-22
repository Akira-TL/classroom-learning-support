import { z } from "zod";
import { request } from "../api";
import { explanationSchema, tagLabelSchema } from "./labels/types";

export const staffLessonSchema = z.object({ id: z.string(), title: z.string(), date: z.string(),
  question_count: z.number().int() });
export const wholeReportSchema = z.object({ classroom_id: z.string(),
  perspective: z.enum(["teacher", "head_teacher", "teaching_director"]),
  content: explanationSchema.shape.content,
  speech_scope: z.enum(["segments", "markers"]).default("segments"),
  utterance_count: z.number().int(),
  question_count: z.number().int(),
  sounds: z.array(z.object({ label: tagLabelSchema, count: z.number().int().nonnegative() })) });
export type StaffLesson = z.infer<typeof staffLessonSchema>;
export type WholeReport = z.infer<typeof wholeReportSchema>;
export const staffApi = {
  lessons: () => request("/staff/classrooms", z.array(staffLessonSchema)),
  report: (id: string) => request(`/staff/classrooms/${encodeURIComponent(id)}/report`, wholeReportSchema, "POST"),
};


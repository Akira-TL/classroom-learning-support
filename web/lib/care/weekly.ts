import { z } from "zod";
import { request } from "../api";

export const familySoundSchema = z.enum([
  "cough", "sneeze", "throat_clear", "desk_tap", "pen_sound", "pen_drop", "chair_movement",
  "snoring", "sigh", "laughter", "inattention", "sleeping",
]);
const weeklyRecordSchema = z.object({
  start: z.string(), end: z.string(), lesson_count: z.number().int().positive(),
  recorded_minutes: z.number().int().positive(),
  voice: z.object({
    median_pitch_hz: z.number().int().positive(), tone: z.string(), volume: z.string(),
    speech_count: z.number().int().nonnegative(), spontaneous_answers: z.number().int().nonnegative(),
    answer_opportunities: z.number().int().positive(), response_delay_seconds: z.number().nonnegative(),
    typical_phrases: z.array(z.string()).min(1),
  }),
  sounds: z.array(z.object({ kind: familySoundSchema, count: z.number().int().nonnegative() })),
});
const narrativeSchema = z.object({
  overview: z.string().min(20).max(170), expression: z.string().min(20).max(170),
  wellbeing: z.string().min(20).max(170), support: z.string().min(20).max(170),
}).refine((content) => {
  const length = Object.values(content).join("").length;
  return length >= 100 && length <= 500;
});
const weeklyReportSchema = z.object({
  student_id: z.string(), classroom_id: z.string(), history: z.array(weeklyRecordSchema).length(4),
  content: narrativeSchema,
});
export type FamilySound = z.infer<typeof familySoundSchema>;
export type WeeklyRecord = z.infer<typeof weeklyRecordSchema>;
export type FamilyWeeklyReport = z.infer<typeof weeklyReportSchema>;
export const familyWeeklyApi = {
  report: () => request("/care/me/weekly-report", weeklyReportSchema, "POST"),
};
export const familySoundNames: Record<FamilySound, string> = {
  cough: "咳嗽", sneeze: "打喷嚏", throat_clear: "清嗓", desk_tap: "敲桌子", pen_sound: "按笔",
  pen_drop: "掉笔", chair_movement: "移动板凳", snoring: "打呼噜", sigh: "叹气", laughter: "笑声",
  inattention: "走神", sleeping: "睡觉",
};

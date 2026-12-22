from datetime import date
from typing import Literal

from pydantic import Field

from ...classroom.classrooms import Question
from ...models import StrictModel
from ..explanations.models import ExplainContent
from ..tags.models import TagLabel

StaffPerspective = Literal["teacher", "head_teacher", "teaching_director"]


class StaffLesson(StrictModel):
    id: str
    title: str
    date: date
    question_count: int


class LessonLine(StrictModel):
    start_ms: int
    end_ms: int
    speaker: Literal["teacher", "students"]
    text: str


class SoundCount(StrictModel):
    label: TagLabel
    count: int = Field(ge=0)


class WholeContext(StrictModel):
    title: str
    objective: str
    questions: list[Question]
    speech_scope: Literal["segments", "markers"] = "segments"
    utterance_count: int
    teacher_utterance_count: int
    student_utterance_count: int
    sounds: list[SoundCount]
    lines: list[LessonLine]


class WholeReport(StrictModel):
    classroom_id: str
    perspective: StaffPerspective
    content: ExplainContent
    speech_scope: Literal["segments", "markers"] = "segments"
    utterance_count: int
    question_count: int
    sounds: list[SoundCount]

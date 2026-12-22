from datetime import date
from typing import Literal, Self

from pydantic import Field, model_validator

from ...models import StrictModel

SoundKind = Literal[
    "cough",
    "sneeze",
    "throat_clear",
    "desk_tap",
    "pen_sound",
    "pen_drop",
    "chair_movement",
    "snoring",
    "sigh",
    "laughter",
    "inattention",
    "sleeping",
]


class WeeklySound(StrictModel):
    kind: SoundKind
    count: int = Field(ge=0)


class VoiceRecord(StrictModel):
    median_pitch_hz: int = Field(gt=0)
    tone: str
    volume: str
    speech_count: int = Field(ge=0)
    spontaneous_answers: int = Field(ge=0)
    answer_opportunities: int = Field(gt=0)
    response_delay_seconds: float = Field(ge=0)
    typical_phrases: list[str] = Field(min_length=1, max_length=3)


class WeeklyRecord(StrictModel):
    start: date
    end: date
    lesson_count: int = Field(gt=0)
    recorded_minutes: int = Field(gt=0)
    voice: VoiceRecord
    sounds: list[WeeklySound]


class FamilyNarrative(StrictModel):
    overview: str = Field(min_length=20, max_length=170)
    expression: str = Field(min_length=20, max_length=170)
    wellbeing: str = Field(min_length=20, max_length=170)
    support: str = Field(min_length=20, max_length=170)

    @model_validator(mode="after")
    def report_length(self) -> Self:
        length = sum(len(value) for value in (self.overview, self.expression, self.wellbeing, self.support))
        if not 100 <= length <= 500:
            raise ValueError("家长报告正文应为100至500字")
        return self


class WeeklyReport(StrictModel):
    student_id: str
    classroom_id: str
    history: list[WeeklyRecord] = Field(min_length=4, max_length=4)
    content: FamilyNarrative


class ParentContext(StrictModel):
    data_origin: Literal["demonstration"] = "demonstration"
    student_id: str
    history: list[WeeklyRecord]

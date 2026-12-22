from typing import Literal

from ..audio.media import AudioAsset
from ..audio.models import Utterance
from ..care.tags.models import TagBatch
from ..classroom.classrooms import Classroom
from ..models import StrictModel


class SegmentRow(StrictModel):
    classroom_id: str
    utterance: Utterance


class AudioRow(StrictModel):
    classroom_id: str
    asset: AudioAsset


class DemoFixture(StrictModel):
    format_version: Literal[1] = 1
    classrooms: list[Classroom]
    tag_batches: list[TagBatch]
    segments: list[SegmentRow]
    audio: list[AudioRow]

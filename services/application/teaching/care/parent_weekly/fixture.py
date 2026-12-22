"""独立的家长四周演示资料，不写入录音转写或原始声音标注。"""

from datetime import date, timedelta

from .models import SoundKind, VoiceRecord, WeeklyRecord, WeeklySound

SOUND_SERIES: tuple[tuple[SoundKind, tuple[int, int, int, int]], ...] = (
    ("cough", (0, 1, 1, 6)),
    ("sneeze", (0, 0, 1, 2)),
    ("throat_clear", (0, 0, 1, 2)),
    ("desk_tap", (1, 1, 2, 4)),
    ("pen_sound", (2, 2, 3, 5)),
    ("pen_drop", (0, 1, 1, 2)),
    ("chair_movement", (2, 2, 2, 3)),
    ("snoring", (0, 0, 0, 1)),
    ("sigh", (1, 0, 1, 2)),
    ("laughter", (4, 5, 4, 2)),
    ("inattention", (0, 1, 1, 2)),
    ("sleeping", (0, 0, 0, 1)),
)
VOICES = (
    VoiceRecord(
        median_pitch_hz=238,
        tone="语调自然，起伏清晰",
        volume="音量清晰",
        speech_count=12,
        spontaneous_answers=3,
        answer_opportunities=10,
        response_delay_seconds=2.4,
        typical_phrases=["我想试一试", "我觉得还可以这样算"],
    ),
    VoiceRecord(
        median_pitch_hz=244,
        tone="语调较活泼，起伏丰富",
        volume="音量清晰",
        speech_count=15,
        spontaneous_answers=5,
        answer_opportunities=10,
        response_delay_seconds=2.0,
        typical_phrases=["我想试一试", "你先说，我来补充"],
    ),
    VoiceRecord(
        median_pitch_hz=240,
        tone="语调自然，起伏稳定",
        volume="音量清晰",
        speech_count=14,
        spontaneous_answers=5,
        answer_opportunities=10,
        response_delay_seconds=2.2,
        typical_phrases=["我来解释一下", "我想再想一想"],
    ),
    VoiceRecord(
        median_pitch_hz=215,
        tone="音调较前几周低，语调起伏减小",
        volume="说话声音较轻",
        speech_count=9,
        spontaneous_answers=2,
        answer_opportunities=10,
        response_delay_seconds=3.8,
        typical_phrases=["我想再想一想", "我有一点累，不过想试试"],
    ),
)


def four_weeks(ending: date) -> list[WeeklyRecord]:
    monday = ending - timedelta(days=ending.weekday())
    return [
        WeeklyRecord(
            start=monday - timedelta(weeks=3 - index),
            end=monday - timedelta(weeks=3 - index) + timedelta(days=6),
            lesson_count=2,
            recorded_minutes=20,
            voice=voice,
            sounds=[WeeklySound(kind=kind, count=counts[index]) for kind, counts in SOUND_SERIES],
        )
        for index, voice in enumerate(VOICES)
    ]

"""扩充演示名单与状态，只保存标注和课堂上下文，不保存用户拖入的视频。"""

from datetime import date, timedelta
from pathlib import Path

from ..care.tags.models import TagImport, TagLabel, TagValue
from ..care.tags.store import TagStore
from ..classroom.classrooms import Classroom, CreateClassroom, DEMO_STUDENTS, UpdateClassroom
from ..classroom.storage import SQLiteStore

PROFILES: tuple[tuple[tuple[TagLabel, str, int, int], ...], ...] = (
    (("pen_sound", "按笔", 1, 5),), (("chair_movement", "移动板凳", 2, 1),),
    (("cough", "咳嗽", 0, 2), ("sneeze", "打喷嚏", 0, 1)),
    (("snoring", "打呼噜", 0, 1), ("sleeping", "睡觉", 0, 1)), (("desk_tap", "敲桌子", 2, 4),),
    (("pen_drop", "掉笔", 1, 0), ("pen_sound", "按笔", 2, 1)), (("inattention", "走神", 1, 0),),
    (("other", "笑声", 3, 4), ("pen_sound", "按笔", 1, 0)),
)


def seed_students(tags: TagStore, classroom: Classroom, first: int, duration: int) -> None:
    for number in range(first, 25):
        student = f"student-{number:02d}"
        for period in (0, 1):
            observed = classroom.date - timedelta(days=7 if period == 0 else 0)
            session = f"roster24-{classroom.id[:8]}-{student}-{observed.isoformat()}"
            values = [TagValue(tag_id=f"{student}-{label}", label=label, original_label=name,
                               category="external_state" if label in {"sleeping", "inattention"} else "audible_event",
                               start_ms=3000 + ((number * 7 + index * 11) % (duration // 1000 - 6)) * 1000,
                               end_ms=5000 + ((number * 7 + index * 11) % (duration // 1000 - 6)) * 1000,
                               count=before if period == 0 else after)
                      for index, (label, name, before, after) in enumerate(PROFILES[(number - 4) % len(PROFILES)])]
            tags.save(classroom.id, classroom.teacher_id, TagImport(
                import_id=session, student_id=student, observed_on=observed, session_id=session,
                source_name="课堂状态记录", source_version="roster24-v1", source_description="独立演示状态资料",
                data_origin="demonstration", capture_conditions="固定课堂片段", captured_duration_ms=duration,
                identity_confirmed=True, confirmed=True, tags=values,
            ))


def seed_video_events(tags: TagStore, classroom: Classroom) -> None:
    events: tuple[tuple[int, int, int, TagLabel, str], ...] = (
        (5, 13270, 14010, "other", "衣服摩擦声"), (8, 28080, 29020, "other", "衣服摩擦声"),
        (7, 30040, 31060, "chair_movement", "拖拉凳子声"), (17, 33010, 35260, "other", "学生低声私语"),
        (9, 38010, 38210, "pen_drop", "笔掉落声"), (2, 41200, 43280, "cough", "咳嗽声"),
        (7, 47130, 48270, "chair_movement", "凳子拖拉声"), (18, 54040, 56240, "other", "笑声"),
        (20, 57260, 60000, "desk_tap", "拍桌声"),
    )
    supplemental: tuple[tuple[int, int, int, TagLabel, str], ...] = (
        (5, 7000, 8300, "other", "翻书声"), (12, 17500, 19000, "pen_sound", "按笔声"),
        (11, 22100, 22800, "other", "清嗓声"), (23, 44300, 45500, "other", "低声私语"),
        (16, 62200, 63100, "chair_movement", "拖拉凳子声"),
        (4, 9200, 10600, "other", "学生回应"), (8, 21300, 22800, "other", "学生回应"),
        (13, 35800, 37400, "other", "学生回应"), (21, 50200, 52100, "other", "学生回应"),
    )
    for index, (number, start, end, label, name) in enumerate(events + supplemental):
        session = f"video-event-{index:02d}"
        tags.save(classroom.id, classroom.teacher_id, TagImport(
            import_id=session, student_id=f"student-{number:02d}", observed_on=classroom.date,
            session_id=session, source_name="课堂实录声音事件", source_version="provided-v1",
            source_description="时间与声音来自用户标注，学生归属由演示场景设定",
            data_origin="demonstration", capture_conditions="65秒视频", captured_duration_ms=65000,
            identity_confirmed=True, confirmed=True,
            tags=[TagValue(tag_id=session, label=label, original_label=name, category="audible_event",
                           start_ms=start, end_ms=end, count=1)],
        ))


def main() -> None:
    root = Path(__file__).resolve().parents[4]
    store = SQLiteStore(root / "data/private/classroom.sqlite3")
    tags = TagStore(store)
    cid, teacher = "02f648a060f34b4a9f9dca677dc8ceed", "teacher-01"
    classroom = store.get_classroom(teacher, cid)
    if classroom.students != list(DEMO_STUDENTS):
        classroom = store.update_classroom(teacher, cid, UpdateClassroom(
            title=classroom.title, date=classroom.date, objective=classroom.objective,
            students=list(DEMO_STUDENTS), questions=classroom.questions, source=classroom.source,
            authorization=classroom.authorization, expected_revision=classroom.revision,
        ))
    seed_students(tags, classroom, 4, 160385)
    video = store.create_classroom(teacher, CreateClassroom(
        title="课堂实录", date=date(2026, 10, 31), students=list(DEMO_STUDENTS), questions=[],
        objective="关注课堂互动、学生表达及声音事件中的状态变化",
        source="课堂视频与声音事件标注", authorization="用户提供资料并授权补充演示情境",
        idempotency_key="classroom-video-1534588522-20261031",
    ))
    seed_students(tags, video, 1, 65000)
    seed_video_events(tags, video)
    print("两节演示课堂均已设置24名学生与两期状态，录音转写保留；视频文件不写入存储。")


if __name__ == "__main__":
    main()


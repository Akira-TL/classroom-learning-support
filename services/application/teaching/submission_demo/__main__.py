import argparse
import hashlib
import re
import shutil
from pathlib import Path

from ..api import create_app
from ..audio.media import AudioAsset
from ..audio.models import Utterance
from ..care.tags.models import TagBatch
from ..classroom.classrooms import Classroom, ClassroomContent
from ..classroom.storage import SQLiteStore
from .models import AudioRow, DemoFixture, SegmentRow

ROOT = Path(__file__).resolve().parents[4]
FIXTURE = ROOT / "data/demo/submission.json"


def audio_filename(asset: AudioAsset) -> str:
    if not re.fullmatch(r"[a-f0-9]{32}", asset.id):
        raise ValueError("音频资料标识无效")
    return f"{asset.id}.wav"


def export_fixture(database: Path) -> None:
    store = SQLiteStore(database)
    with store.connection() as db:
        db.execute("BEGIN")
        classrooms = [item for row in db.execute("SELECT payload FROM classrooms WHERE teacher_id='teacher-01'")
                      if (item := Classroom.model_validate_json(row[0])).title.startswith(
                          ("手指加减法课堂", "分数的初步认识", "课堂实录"))]
        ids = {item.id for item in classrooms}
        batches = [batch for row in db.execute("SELECT body FROM care_tag_batches")
                   if (batch := TagBatch.model_validate_json(row[0])).classroom_id in ids]
        segments = [SegmentRow(classroom_id=row[0], utterance=Utterance.model_validate_json(row[1]))
                    for row in db.execute("SELECT classroom_id,body FROM utterances") if row[0] in ids]
        audio = [AudioRow(classroom_id=row[0], asset=AudioAsset.model_validate_json(row[1]))
                 for row in db.execute("SELECT classroom_id,body FROM audio_assets") if row[0] in ids]
    available: list[AudioRow] = []
    for row in audio:
        source = database.parent / "audio" / audio_filename(row.asset)
        if source.is_file():
            destination = FIXTURE.parent / "audio" / source.name
            destination.parent.mkdir(parents=True, exist_ok=True)
            if not destination.exists():
                shutil.copy2(source, destination)
            available.append(row)
    fixture = DemoFixture(classrooms=classrooms, tag_batches=batches, segments=segments, audio=available)
    FIXTURE.parent.mkdir(parents=True, exist_ok=True)
    FIXTURE.write_text(fixture.model_dump_json(indent=2), encoding="utf-8")
    print(f"已导出演示资料：课堂{len(classrooms)}、标注批次{len(batches)}、发言片段{len(segments)}、音频{len(available)}。")


def import_fixture(database: Path) -> None:
    if not database.resolve().is_relative_to(ROOT):
        raise ValueError("演示数据库必须位于项目目录内")
    fixture = DemoFixture.model_validate_json(FIXTURE.read_bytes())
    app = create_app(database)
    store: SQLiteStore = app.state.store
    owners = {item.id: item.teacher_id for item in fixture.classrooms}
    with store.connection() as db:
        db.execute("BEGIN IMMEDIATE")
        for classroom in fixture.classrooms:
            existing = db.execute("SELECT teacher_id FROM classrooms WHERE id=?", (classroom.id,)).fetchone()
            if existing and existing[0] != classroom.teacher_id:
                raise ValueError("已有课堂归属与演示资料冲突")
            content = ClassroomContent.model_validate(classroom.model_dump(exclude={"id", "teacher_id", "revision"}))
            fingerprint = hashlib.sha256(content.model_dump_json().encode()).hexdigest()
            db.execute("INSERT OR IGNORE INTO classrooms VALUES (?,?,?,?,?,?)",
                       (classroom.id, classroom.teacher_id, classroom.revision, classroom.model_dump_json(),
                        f"submission-{classroom.id}", fingerprint))
        for batch in fixture.tag_batches:
            if owners.get(batch.classroom_id) != batch.teacher_id:
                raise ValueError("标注归属与课堂不一致")
            db.execute("INSERT OR IGNORE INTO care_tag_batches VALUES (?,?,?,?)",
                       (batch.id, batch.classroom_id, batch.teacher_id, batch.model_dump_json()))
        for row in fixture.segments:
            if row.classroom_id not in owners:
                raise ValueError("发言片段不属于演示课堂")
            item = row.utterance
            db.execute("INSERT OR IGNORE INTO utterances VALUES (?,?,?,?)",
                       (row.classroom_id, item.session_id, item.segment_id, item.model_dump_json()))
        for row in fixture.audio:
            if row.classroom_id not in owners:
                raise ValueError("音频不属于演示课堂")
            source = FIXTURE.parent / "audio" / audio_filename(row.asset)
            if not source.is_file():
                raise ValueError("演示音频缺失")
            target = database.parent / "audio" / source.name
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.exists():
                shutil.copy2(source, target)
            elif hashlib.sha256(target.read_bytes()).digest() != hashlib.sha256(source.read_bytes()).digest():
                raise ValueError("已有音频与演示资料不一致")
            db.execute("INSERT OR IGNORE INTO audio_assets VALUES (?,?,?,?)",
                       (row.classroom_id, row.asset.session_id, row.asset.id, row.asset.model_dump_json()))
    print(f"演示初始化完成：{len(fixture.classrooms)}节课堂。视频从课堂库拖入；账号不需要密码。")


def main() -> None:
    parser = argparse.ArgumentParser(description="导出或初始化可移植演示资料")
    parser.add_argument("action", choices=("export", "import"))
    parser.add_argument("--database", type=Path, default=ROOT / "data/private/classroom.sqlite3")
    args = parser.parse_args()
    if args.action == "export":
        export_fixture(args.database)
    else:
        import_fixture(args.database)


if __name__ == "__main__":
    main()

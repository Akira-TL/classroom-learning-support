import hashlib
import os
import sqlite3

import httpx

from ...classroom.auth import User
from ...classroom.classrooms import Classroom
from ...classroom.storage import SQLiteStore, StoreError
from ...deepseek import DeepSeek, GenerationError
from ...overview.store import AUTHORIZED_TEACHER
from ..tags.models import TagBatch
from .fixture import four_weeks
from .models import FamilyNarrative, ParentContext, WeeklyReport
from .prompt import PROMPT


class ParentWeeklyStore:
    def __init__(self, store: SQLiteStore) -> None:
        self.store = store
        with store.connection() as db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS parent_weekly_reports "
                "(cache_key TEXT PRIMARY KEY, classroom_id TEXT NOT NULL, body TEXT NOT NULL)"
            )

    def source(self, db: sqlite3.Connection, user: User) -> tuple[Classroom, ParentContext, str]:
        if user.role != "parent" or user.id != "parent-01" or user.student_id != "student-01":
            raise StoreError(403, "只能查看已绑定孩子的周报")
        classrooms = [
            Classroom.model_validate_json(row[0])
            for row in db.execute(
                "SELECT payload FROM classrooms WHERE teacher_id=? ORDER BY rowid DESC", (AUTHORIZED_TEACHER,)
            )
        ]
        classroom = next((item for item in classrooms if user.student_id in item.students), None)
        if classroom is None:
            raise StoreError(404, "暂无课堂记录")
        batches = [
            TagBatch.model_validate_json(row[0])
            for row in db.execute("SELECT body FROM care_tag_batches WHERE classroom_id=?", (classroom.id,))
        ]
        batches = [batch for batch in batches if batch.student_id == user.student_id]
        if not batches or any(batch.data_origin != "demonstration" for batch in batches):
            raise StoreError(409, "当前课堂暂无周报资料")
        context = ParentContext(student_id=user.student_id, history=four_weeks(classroom.date))
        versions = ";".join(sorted(f"{batch.id}/{batch.revision}" for batch in batches))
        fingerprint = hashlib.sha256(
            (classroom.model_dump_json() + context.model_dump_json() + versions).encode()
        ).hexdigest()
        return classroom, context, fingerprint

    def generate(self, user: User) -> WeeklyReport:
        with self.store.connection() as db:
            classroom, context, fingerprint = self.source(db, user)
        model_name = os.getenv("DEEPSEEK_MODEL", "deepseek-flash")
        cache_key = hashlib.sha256(f"{classroom.id}:{model_name}:{PROMPT}:{fingerprint}".encode()).hexdigest()
        with self.store.connection() as db:
            row = db.execute("SELECT body FROM parent_weekly_reports WHERE cache_key=?", (cache_key,)).fetchone()
            if row:
                return WeeklyReport.model_validate_json(row[0])
        try:
            with httpx.Client(trust_env=False) as client:
                model = DeepSeek.from_environment(client)
                narrative = model._generate(PROMPT, context.model_dump_json(), FamilyNarrative)
        except GenerationError as error:
            raise StoreError(502, str(error)) from None
        with self.store.connection() as db:
            db.execute("BEGIN IMMEDIATE")
            latest_classroom, _, updated = self.source(db, user)
            if latest_classroom.id != classroom.id or updated != fingerprint:
                raise StoreError(409, "课堂资料已更新")
            report = WeeklyReport(
                student_id=user.student_id, classroom_id=classroom.id, history=context.history, content=narrative
            )
            db.execute(
                "INSERT OR IGNORE INTO parent_weekly_reports VALUES (?,?,?)",
                (cache_key, classroom.id, report.model_dump_json()),
            )
        return report

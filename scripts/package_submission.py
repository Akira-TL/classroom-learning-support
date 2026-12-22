"""打包比赛交付物：从当前工作目录取源码，不导出密钥或运行状态。"""

import argparse
import hashlib
import os
import re
import shutil
import zipfile
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAMP = "20261101"
OUTPUT = ROOT / "artifacts" / "submission" / STAMP
TOP = "classroom-learning-support"
SOURCE_FOLDERS = ("web", "services", "scripts", "contracts", "docs", "data/demo")
SOURCE_FILES = ("README.md", "CONTEXT.md", ".env.example", ".gitignore")
SKIP_DIRS = frozenset({
    ".git", ".agents", ".codex", ".venv", "node_modules", ".next", "__pycache__",
    ".pytest_cache", ".ruff_cache", ".mypy_cache", ".cache", ".scratch", "logs",
    "artifacts", "models", "dist", "coverage", "htmlcov",
})
SKIP_SUFFIXES = frozenset({".pyc", ".pyo", ".tsbuildinfo", ".sqlite", ".sqlite3", ".db"})
TEXT_SUFFIXES = frozenset({
    ".md", ".txt", ".py", ".ts", ".tsx", ".mts", ".css", ".json", ".jsonl",
    ".toml", ".lock", ".yaml", ".yml", ".sh", ".ps1", ".example", ".html",
})
CREDENTIALS = (
    re.compile(rb"sk-[A-Za-z0-9_-]{24,}"),
    re.compile(rb"gh[pousr]_[A-Za-z0-9]{30,}"),
    re.compile(rb"github_pat_[A-Za-z0-9_]{40,}"),
    re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
)
REQUIRED = frozenset({
    "README.md", ".env.example", "web/package.json", "web/package-lock.json",
    "web/app/page.tsx", "services/application/pyproject.toml",
    "services/application/uv.lock", "services/application/teaching/server.py",
    "services/application/teaching/submission_demo/__main__.py",
    "services/speech/pyproject.toml", "services/speech/uv.lock",
    "scripts/setup-local.sh", "scripts/init-demo.sh", "scripts/run-api.sh",
    "scripts/run-web.sh", "scripts/stop.sh", "data/demo/submission.json",
    f"docs/submission/运行说明_{STAMP}.md",
})


@dataclass(frozen=True)
class PackagedFile:
    path: Path
    archive_name: str
    size: int


def eligible(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    if any(part in SKIP_DIRS for part in relative.parts):
        return False
    if path.name.startswith(".env") and relative.as_posix() != ".env.example":
        return False
    if path.name.endswith((".sqlite3-wal", ".sqlite3-shm", ".db-wal", ".db-shm")):
        return False
    if path.suffix.lower() in SKIP_SUFFIXES:
        return False
    if relative.as_posix().startswith("web/public/audio-worklet/"):
        return False
    return True


def collect_source() -> list[PackagedFile]:
    paths = [ROOT / name for name in SOURCE_FILES]
    for folder in SOURCE_FOLDERS:
        for current, directories, filenames in os.walk(ROOT / folder, followlinks=False):
            current_path = Path(current)
            directories[:] = [name for name in sorted(directories)
                              if name not in SKIP_DIRS and not (current_path / name).is_symlink()]
            paths.extend(current_path / name for name in sorted(filenames))
    result: list[PackagedFile] = []
    for path in sorted(paths):
        if not eligible(path):
            continue
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT.resolve()):
            raise ValueError(f"源文件超出项目边界：{path.relative_to(ROOT)}")
        if not path.is_file():
            raise ValueError(f"缺少源文件：{path.relative_to(ROOT)}")
        relative = path.relative_to(ROOT).as_posix()
        if path.suffix.lower() in TEXT_SUFFIXES or path.name == ".gitignore":
            content = path.read_bytes()
            if any(pattern.search(content) for pattern in CREDENTIALS):
                raise ValueError(f"检测到疑似凭证，未打包：{relative}")
        result.append(PackagedFile(path, f"{TOP}/{relative}", path.stat().st_size))
    names = {item.archive_name.removeprefix(f"{TOP}/") for item in result}
    if missing := REQUIRED - names:
        raise ValueError(f"源码包缺少必要文件：{', '.join(sorted(missing))}")
    if not any(name.startswith("data/demo/audio/") and name.endswith(".wav") for name in names):
        raise ValueError("缺少可恢复的演示录音")
    return result


def create_zip(destination: Path, files: list[PackagedFile], *, compress: bool = True) -> None:
    compression = zipfile.ZIP_DEFLATED if compress else zipfile.ZIP_STORED
    with zipfile.ZipFile(destination, "w", compression=compression, compresslevel=6 if compress else None) as archive:
        for item in files:
            archive.write(item.path, item.archive_name)
    with zipfile.ZipFile(destination) as archive:
        if archive.testzip() is not None:
            raise ValueError(f"压缩包完整性检查失败：{destination.name}")
        if len(archive.namelist()) != len(files):
            raise ValueError("压缩包文件数量不一致")


def checksum(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description="生成比赛源码、素材与提交整包")
    parser.add_argument("--video", type=Path, required=True)
    parser.add_argument("--annotation", type=Path, required=True)
    args = parser.parse_args()
    if not args.video.is_file() or not args.annotation.is_file():
        raise ValueError("演示视频或标注文本不存在")
    source = collect_source()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    source_zip = OUTPUT / f"课堂学习支持_源码_{STAMP}.zip"
    create_zip(source_zip, source)
    material_zip = OUTPUT / f"课堂学习支持_演示素材_{STAMP}.zip"
    material_files = [PackagedFile(path, path.name, path.stat().st_size)
                      for path in (args.video, args.annotation)]
    create_zip(material_zip, material_files)
    standalone: list[Path] = [source_zip, material_zip]
    for name in (f"运行说明_{STAMP}.md", f"提交说明_{STAMP}.md"):
        target = OUTPUT / name
        shutil.copy2(ROOT / "docs/submission" / name, target)
        standalone.append(target)
    sums = OUTPUT / "SHA256SUMS.txt"
    sums.write_text("\n".join(f"{checksum(path)}  {path.name}" for path in standalone) + "\n", encoding="utf-8")
    bundle = OUTPUT / f"课堂学习支持_比赛提交包_{STAMP}.zip"
    create_zip(bundle, [PackagedFile(path, path.name, path.stat().st_size)
                       for path in (*standalone, sums)], compress=False)
    bundle_checksum = OUTPUT / f"{bundle.name}.sha256"
    bundle_checksum.write_text(f"{checksum(bundle)}  {bundle.name}\n", encoding="utf-8")
    print(f"源码文件：{len(source)}，已排除密钥、数据库、会话、依赖和运行缓存。")
    for path in (*standalone, sums, bundle, bundle_checksum):
        print(f"{path.name}：{path.stat().st_size:,}字节")
    print(f"交付目录：{OUTPUT}")


if __name__ == "__main__":
    main()

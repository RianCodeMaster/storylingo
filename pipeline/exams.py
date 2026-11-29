"""Exams you can train for, read from content/exams/<target>/<exam>.yaml (docs/dtz.md).

An exam file is in the target language: its parts and, per part, what the learner practises. Next to it,
<exam>.<base>.yaml holds what a learner with that base language sees around it (names, labels, help, meanings).
The app needs no database for this: `sync` writes everything into web/lib/exams.json, and `check` reports a base
language whose texts miss a key or a {placeholder}. Nothing here belongs to one exam or one language pair.

Part kinds (each has its own screen in the app):
  self-intro   introduce yourself: the learner's own facts (fields) fill sentence templates (lines) into a personal
               text, practised sentence by sentence (DTZ Sprechen Teil 1).
"""
import json
import re
from functools import cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field as Alias, model_validator

import yamlio

ROOT = Path(__file__).parent.parent
EXAMS = ROOT / "content" / "exams"
WEB_FILE = ROOT / "web" / "lib" / "exams.json"
SLOT = re.compile(r"\{(\w+)\}")


class Option(BaseModel):
    key: str
    say: str  # how the option sounds inside a sentence of the target language ("aus dem Irak")


class Field(BaseModel):
    key: str
    kind: Literal["text", "year", "choice", "multi"]
    options: list[Option] = []
    optional: bool = False
    when: dict[str, str] = {}  # asked only when another field has this option


class Line(BaseModel):
    key: str
    text: str
    when: dict[str, str] = {}  # said only when the field has this option, or any answer ("filled")


class Part(BaseModel):
    key: str
    kind: Literal["self-intro"]
    keywords: list[str] = []
    fields: list[Field] = []
    lines: list[Line] = []

    @model_validator(mode="after")
    def _consistent(self):
        fields = {f.key: f for f in self.fields}
        for line in self.lines:
            for slot in SLOT.findall(line.text):
                if slot not in fields:
                    raise ValueError(f"{self.key}/{line.key}: {{{slot}}} is not a field")
            for name, value in line.when.items():
                if name not in fields:
                    raise ValueError(f"{self.key}/{line.key}: when {name} is not a field")
                if value != "filled" and value not in {o.key for o in fields[name].options}:
                    raise ValueError(f"{self.key}/{line.key}: {name} has no option {value}")
        for f in self.fields:
            if f.kind in ("choice", "multi") and not f.options:
                raise ValueError(f"{self.key}/{f.key}: a {f.kind} field needs options")
        return self


class Exam(BaseModel):
    id: str
    target: str
    level: str
    and_: str = Alias(alias="and")  # how a list ends: "Arabisch, Englisch und Kurdisch"
    parts: list[Part]


def exam_files() -> list[Path]:
    """The exam files themselves: <target>/<exam>.yaml (a base language's file has a second dot)."""
    return sorted(p for p in EXAMS.glob("*/*.yaml") if p.stem.count(".") == 0)


@cache
def all_exams() -> dict[str, Exam]:
    exams = {}
    for path in exam_files():
        try:
            exam = Exam.model_validate(yamlio.load(path))
        except Exception as e:  # noqa: BLE001  (a broken file names itself)
            raise SystemExit(f"{path.relative_to(ROOT)}: {e}")
        if exam.target != path.parent.name or exam.id != path.stem:
            raise SystemExit(f"{path.relative_to(ROOT)}: id/target must match the file name and folder")
        exams[exam.id] = exam
    return exams


def texts(exam: Exam, base: str) -> dict | None:
    """What a learner with this base language sees around the exam, or None when that file does not exist."""
    path = EXAMS / exam.target / f"{exam.id}.{base}.yaml"
    return yamlio.load(path) if path.exists() else None


def bases_of(exam: Exam) -> list[str]:
    return sorted(p.name.split(".")[1] for p in (EXAMS / exam.target).glob(f"{exam.id}.*.yaml"))


def gaps(exam: Exam, base: str) -> list[str]:
    """Every key the base language's file misses, and meanings whose {placeholders} differ from the German line."""
    fix = f"(fix: content/exams/{exam.target}/{exam.id}.{base}.yaml)"
    t = texts(exam, base)
    if t is None:
        return [f"{exam.id} [{base}]: no texts {fix}"]
    problems = [f"{exam.id} [{base}]: missing {k} {fix}" for k in ("name", "intro", "and") if not t.get(k)]
    for part in exam.parts:
        p = (t.get("parts") or {}).get(part.key) or {}
        where = f"{exam.id} [{base}] {part.key}"
        problems += [f"{where}: missing {k} {fix}" for k in ("title", "intro", "keywords") if not p.get(k)]
        labels = p.get("fields") or {}
        problems += [f"{where}: no label for field {f.key} {fix}" for f in part.fields
                     if not (labels.get(f.key) or {}).get("label")]
        options = p.get("options") or {}
        for f in part.fields:
            problems += [f"{where}: no name for {f.key} option {o.key} {fix}" for o in f.options
                         if not (options.get(f.key) or {}).get(o.key)]
        meanings = p.get("lines") or {}
        for line in part.lines:
            meaning = meanings.get(line.key)
            if not meaning:
                problems.append(f"{where}: no meaning for line {line.key} {fix}")
            elif set(SLOT.findall(meaning)) != set(SLOT.findall(line.text)):
                problems.append(f"{where}: line {line.key} has other placeholders than the German {fix}")
    return problems


def web_data() -> dict:
    """Per exam: the exam itself and its texts per base language, as the app reads them."""
    return {
        exam.id: {**exam.model_dump(by_alias=True), "texts": {b: texts(exam, b) for b in bases_of(exam)}}
        for exam in all_exams().values()
    }


def web_json() -> str:
    return json.dumps(web_data(), ensure_ascii=False, indent=2) + "\n"


def write_web() -> bool:
    """Write web/lib/exams.json; True when it changed."""
    text = web_json()
    if WEB_FILE.exists() and WEB_FILE.read_text(encoding="utf-8") == text:
        return False
    WEB_FILE.write_text(text, encoding="utf-8", newline="\n")
    return True


def problems() -> list[str]:
    """For `check`: the app's copy current and every base language's texts complete."""
    found = []
    if not WEB_FILE.exists() or WEB_FILE.read_text(encoding="utf-8") != web_json():
        found.append("web/lib/exams.json is out of date (fix: storylingo.py sync)")
    for exam in all_exams().values():
        for base in bases_of(exam):
            found += gaps(exam, base)
    return found

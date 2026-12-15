"""Exams you can train for, read from content/exams/<target>/<exam>.yaml (docs/dtz.md).

An exam file is in the target language: its parts and, per part, what the learner practises. Next to it,
<exam>.<base>.yaml holds what a learner with that base language sees around it (names, labels, help, meanings).
The app needs no database for this: `sync` writes everything into web/lib/exams.json, and `check` reports a base
language whose texts miss a key or a {placeholder}. Nothing here belongs to one exam or one language pair.

Part kinds (each has its own screen in the app):
  self-intro   introduce yourself: the learner's own facts (fields) fill sentence templates (lines) into a personal
               text, practised sentence by sentence (DTZ Sprechen Teil 1).
  photo        talk about a photo: a fixed frame (steps and phrases) that fits every photo, and per topic a photo,
               a model answer in that frame and the examiner's questions with model answers (DTZ Sprechen Teil 2).
               The photo is web/public/exams/<exam>/<topic>.webp, made from the topic's `picture` (`exams.py
               pictures`, with the local generator).
  plan         plan something together (DTZ Sprechen Teil 3): phrases per function (propose, agree, disagree …) and
               per task a sheet (situation, points) and turns: what the partner says (the app plays the partner,
               written to fit whatever the learner proposes) and a model answer. The turns are the model conversation.
  letter       write a short e-mail (DTZ Schreiben): building blocks per function and per task a sheet (situation,
               four points) and a model letter whose lines say which point they answer. Exam mode checks what a
               computer can (greeting, ending, length, Sie/du, linkers); the learner checks the points.
  reading      reading in the exam's format (DTZ Lesen): sections of texts and items (choice a/b/c, true/false,
               match a text or x), numbered through the part; per item an explanation in the base language.
  listening    the same, but the texts are scripts spoken by the browser voice (DTZ Hören).
"""
import json
import re
from functools import cache
from pathlib import Path
from typing import Annotated, Literal, Union

from pydantic import AliasChoices, BaseModel, Field as Alias, model_validator

import yamlio

ROOT = Path(__file__).parent.parent
EXAMS = ROOT / "content" / "exams"
WEB_FILE = ROOT / "web" / "lib" / "exams.json"
WEB_PUBLIC = ROOT / "web" / "public" / "exams"  # the photos of photo parts, served as /exams/<exam>/<topic>.webp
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


class FollowUp(BaseModel):
    """A question the examiner asks after the introduction (Teil 1b); question and answer may use the fields."""
    key: str
    level: Literal["A2", "B1"]
    question: str
    answer: str  # a model answer
    when: dict[str, str] = {}


class IntroTiming(BaseModel):
    talk_min: int
    talk_max: int
    answer_max: int


class SelfIntro(BaseModel):
    key: str
    kind: Literal["self-intro"]
    keywords: list[str] = []
    fields: list[Field] = []
    lines: list[Line] = []
    # Exam mode (all optional: without followups there is none).
    task: str | None = None  # what the examiner says to begin
    again: str | None = None
    timing: IntroTiming | None = None
    linkers: list[str] = []
    followups: list[FollowUp] = []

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
        for q in self.followups:
            for slot in SLOT.findall(q.question + q.answer):
                if slot not in fields:
                    raise ValueError(f"{self.key}/{q.key}: {{{slot}}} is not a field")
            for name in q.when:
                if name not in fields:
                    raise ValueError(f"{self.key}/{q.key}: when {name} is not a field")
        if self.followups:
            if not (self.task and self.timing):
                raise ValueError(f"{self.key}: followups need a task and a timing (exam mode)")
            # Exam mode asks one of each level; at least one per level must not depend on an optional answer.
            for level in ("A2", "B1"):
                if not any(q.level == level and not q.when for q in self.followups):
                    raise ValueError(f"{self.key}: needs a {level} follow-up without `when`")
        return self


class Phrase(BaseModel):
    key: str
    step: str = Alias(validation_alias=AliasChoices("step", "function"))  # a photo's step, a plan's function
    text: str


class TopicLine(BaseModel):
    key: str
    step: str  # which step of the frame this sentence belongs to
    text: str


class Question(BaseModel):
    key: str
    level: Literal["A2", "B1"] = "A2"  # B1: an opinion, a reason, a comparison
    text: str  # what the examiner asks
    answer: str  # a model answer


class Timing(BaseModel):
    talk_min: int  # seconds: talking about the photo, at least
    talk_max: int  # and at most (the recording stops there)
    answer_max: int  # per question


class Topic(BaseModel):
    key: str
    picture: str  # what the photo shows, for the image generator (English)
    lines: list[TopicLine]
    questions: list[Question] = []


class Photo(BaseModel):
    key: str
    kind: Literal["photo"]
    task: str  # what the examiner says when handing over the photo
    again: str  # how to ask the examiner to repeat a question
    timing: Timing
    linkers: list[str] = []  # words that make it sound B1 (weil, denn …), shown in exam mode when heard
    steps: list[str]
    phrases: list[Phrase] = []
    topics: list[Topic]

    @model_validator(mode="after")
    def _consistent(self):
        for phrase in self.phrases:
            if phrase.step not in self.steps:
                raise ValueError(f"{self.key}/{phrase.key}: step {phrase.step} is not one of {self.steps}")
        for topic in self.topics:
            levels = {q.level for q in topic.questions}
            if topic.questions and levels != {"A2", "B1"}:
                raise ValueError(f"{self.key}/{topic.key}: exam mode asks one A2 and one B1 question; it has {levels}")
            for line in topic.lines:
                if line.step not in self.steps:
                    raise ValueError(f"{self.key}/{topic.key}/{line.key}: step {line.step} is not one of {self.steps}")
        return self


class Turn(BaseModel):
    key: str
    partner: str  # what the partner (the app) says
    answer: str  # a model answer of the learner


class Task(BaseModel):
    key: str
    situation: str  # the sheet: what to plan
    points: list[str]  # and the points to agree on
    turns: list[Turn]


class PlanTiming(BaseModel):
    turn_max: int  # seconds per answer in exam mode


class Plan(BaseModel):
    key: str
    kind: Literal["plan"]
    timing: PlanTiming
    linkers: list[str] = []
    again: str  # how to ask the partner to say it again
    functions: list[str]
    phrases: list[Phrase] = []
    tasks: list[Task]

    @model_validator(mode="after")
    def _consistent(self):
        for phrase in self.phrases:
            if phrase.step not in self.functions:
                raise ValueError(f"{self.key}/{phrase.key}: function {phrase.step} is not one of {self.functions}")
        return self


class LetterLine(BaseModel):
    key: str
    point: int  # which point of the sheet it answers (0: greeting, ending, name)
    text: str


class LetterTask(BaseModel):
    key: str
    register_: Literal["formal", "informal"] = Alias(alias="register")  # (register is a pydantic name)
    situation: str
    points: list[str]
    letter: list[LetterLine]

    @model_validator(mode="after")
    def _consistent(self):
        answered = {line.point for line in self.letter}
        for line in self.letter:
            if not 0 <= line.point <= len(self.points):
                raise ValueError(f"{self.key}/{line.key}: point {line.point} is not on the sheet")
        if missing := set(range(1, len(self.points) + 1)) - answered:
            raise ValueError(f"{self.key}: the model letter does not answer point(s) {sorted(missing)}")
        return self


class LetterTiming(BaseModel):
    minutes: int


class Letter(BaseModel):
    key: str
    kind: Literal["letter"]
    timing: LetterTiming
    words: int  # a guideline for the length
    linkers: list[str] = []
    keys: list[str] = []  # letters to type with buttons (ä, ö …)
    openings: list[str]
    closings: list[str]
    informal: list[str] = []  # words a formal letter must not use (du, dir …)
    functions: list[str]
    phrases: list[Phrase] = []
    tasks: list[LetterTask]


class ReadingText(BaseModel):
    key: str
    title: str | None = None
    body: str


class ReadingItem(BaseModel):
    key: str  # its number on the answer sheet
    type: Literal["choice", "truefalse", "match"]
    prompt: str
    options: list[str] = []  # choice: a, b, c …
    text: str | None = None  # shown right after this text
    answer: str  # choice: a letter; truefalse: richtig / falsch; match: a text key or x


class ReadingSection(BaseModel):
    key: str
    instruction: str
    texts: list[ReadingText] = []
    items: list[ReadingItem]

    @model_validator(mode="after")
    def _consistent(self):
        texts = {t.key for t in self.texts}
        for item in self.items:
            at = f"{self.key}/{item.key}"
            if item.text and item.text not in texts:
                raise ValueError(f"{at}: text {item.text} is not in this section")
            if item.type == "choice":
                letters = [chr(ord("a") + i) for i in range(len(item.options))]
                if len(item.options) < 2 or item.answer not in letters:
                    raise ValueError(f"{at}: a choice needs options and an answer among {letters}")
            elif item.type == "truefalse" and item.answer not in ("richtig", "falsch"):
                raise ValueError(f"{at}: answer richtig or falsch")
            elif item.type == "match" and item.answer != "x" and item.answer not in texts:
                raise ValueError(f"{at}: answer is a text of this section or x")
        return self


class Reading(BaseModel):
    """Reading, or listening: the same sections and items, but a listening text's body is a script that is spoken
    ("Name: text" lines are different speakers) and only shown after checking."""
    key: str
    kind: Literal["reading", "listening"]
    timing: LetterTiming
    score: dict[str, int] = {}  # level -> correct items needed (a guideline)
    labels: dict[str, str]  # richtig, falsch, none: the words on the answer sheet
    sections: list[ReadingSection]
    # Several full exams in one part: each set lists its sections in order (every section in exactly one set).
    # Without sets, all sections are one set.
    sets: list[list[str]] = []

    def groups(self) -> list[list[ReadingSection]]:
        by_key = {s.key: s for s in self.sections}
        return [[by_key[k] for k in keys] for keys in self.sets] if self.sets else [self.sections]

    @model_validator(mode="after")
    def _consistent(self):
        keys = [s.key for s in self.sections]
        if len(keys) != len(set(keys)):
            raise ValueError(f"{self.key}: section keys must be unique")
        if self.sets:
            listed = [k for keys_ in self.sets for k in keys_]
            if sorted(listed) != sorted(keys):
                raise ValueError(f"{self.key}: every section must be in exactly one set")
        for group in self.groups():
            numbers = [i.key for s in group for i in s.items]
            if len(numbers) != len(set(numbers)):
                raise ValueError(f"{self.key}: item numbers must be unique within a set")
        if missing := {"richtig", "falsch", "none"} - set(self.labels):
            raise ValueError(f"{self.key}: labels need {sorted(missing)}")
        return self


Part = Annotated[Union[SelfIntro, Photo, Plan, Letter, Reading], Alias(discriminator="kind")]


class PlanPhase(BaseModel):
    key: str  # base, train, final: its name and advice are in the app's dictionaries
    weeks: int  # this phase while more than this many weeks are left
    basics: int  # percent of the week for words, phrases and stories
    parts: int  # exam parts to train per week


class StudyPlan(BaseModel):
    basics: dict[Literal["words", "phrases", "stories"], int]
    phases: list[PlanPhase]

    @model_validator(mode="after")
    def _consistent(self):
        if sum(self.basics.values()) != 100:
            raise ValueError("plan: the basics must add up to 100 percent")
        weeks = [ph.weeks for ph in self.phases]
        if weeks != sorted(weeks, reverse=True) or weeks[-1] != 0:
            raise ValueError("plan: phases from most weeks left to 0")
        return self


class Mock(BaseModel):
    """Complete practice exams: every part once, in the exam's order, made of the parts' own items."""
    version: str  # the year they are for, shown to the learner ("2027"): raise it only after checking that year's rules
    since: str  # the pass rule holds since this day
    score: dict[Literal["A2", "B1"], int]  # reading and listening together: right answers needed
    exams: list[dict[str, list[str]]]  # per exam: part key -> its item (two letters: the learner chooses one)


def items_of(part) -> list[str]:
    """The items of a part, as in web/lib/exam.ts itemsOf."""
    if isinstance(part, Photo):
        return [t.key for t in part.topics]
    if isinstance(part, (Plan, Letter)):
        return [t.key for t in part.tasks]
    if isinstance(part, Reading):
        return [f"set-{i + 1}" for i in range(len(part.groups()))]
    return []


class Exam(BaseModel):
    id: str
    target: str
    level: str
    and_: str = Alias(alias="and")  # how a list ends: "Arabisch, Englisch und Kurdisch"
    plan: StudyPlan | None = None
    mock: Mock | None = None
    parts: list[Part]

    @model_validator(mode="after")
    def _mocks(self):
        parts = {p.key: p for p in self.parts}
        for n, mock in enumerate(self.mock.exams if self.mock else [], 1):
            if set(mock) != set(parts):
                raise ValueError(f"mock {n}: needs every part once; differs in {sorted(set(mock) ^ set(parts))}")
            for key, items in mock.items():
                have = items_of(parts[key])
                if have and not items:
                    raise ValueError(f"mock {n}: {key} needs an item")
                if unknown := set(items) - set(have):
                    raise ValueError(f"mock {n}: {key} has no {sorted(unknown)}")
        return self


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
        if isinstance(part, SelfIntro):
            problems += _self_intro_gaps(part, p, where, fix)
        elif isinstance(part, Photo):
            problems += _photo_gaps(part, p, where, fix)
        elif isinstance(part, Plan):
            problems += _plan_gaps(part, p, where, fix)
        elif isinstance(part, Letter):
            problems += _letter_gaps(part, p, where, fix)
        else:
            problems += _reading_gaps(part, p, where, fix)
    return problems


def _self_intro_gaps(part: SelfIntro, p: dict, where: str, fix: str) -> list[str]:
    problems = [f"{where}: missing {k} {fix}" for k in ("title", "intro", "keywords") if not p.get(k)]
    labels = p.get("fields") or {}
    problems += [f"{where}: no label for field {f.key} {fix}" for f in part.fields
                 if not (labels.get(f.key) or {}).get("label")]
    options = p.get("options") or {}
    for f in part.fields:
        problems += [f"{where}: no name for {f.key} option {o.key} {fix}" for o in f.options
                     if not (options.get(f.key) or {}).get(o.key)]
    followups = p.get("followups") or {}
    for q in part.followups:
        m = followups.get(q.key) or {}
        if not (m.get("question") and m.get("answer")):
            problems.append(f"{where}: no meaning for follow-up {q.key} {fix}")
        elif set(SLOT.findall(m["question"] + m["answer"])) != set(SLOT.findall(q.question + q.answer)):
            problems.append(f"{where}: follow-up {q.key} has other placeholders than the German {fix}")
    meanings = p.get("lines") or {}
    for line in part.lines:
        meaning = meanings.get(line.key)
        if not meaning:
            problems.append(f"{where}: no meaning for line {line.key} {fix}")
        elif set(SLOT.findall(meaning)) != set(SLOT.findall(line.text)):
            problems.append(f"{where}: line {line.key} has other placeholders than the German {fix}")
    return problems


def _photo_gaps(part: Photo, p: dict, where: str, fix: str) -> list[str]:
    problems = [f"{where}: missing {k} {fix}" for k in ("title", "intro", "task", "frame", "try") if not p.get(k)]
    steps, phrases = p.get("steps") or {}, p.get("phrases") or {}
    problems += [f"{where}: no name for step {s} {fix}" for s in part.steps if not steps.get(s)]
    problems += [f"{where}: no meaning for phrase {ph.key} {fix}" for ph in part.phrases if not phrases.get(ph.key)]
    for topic in part.topics:
        tt = (p.get("topics") or {}).get(topic.key) or {}
        at = f"{where} {topic.key}"
        if not tt.get("title"):
            problems.append(f"{at}: no title {fix}")
        meanings, questions = tt.get("lines") or {}, tt.get("questions") or {}
        problems += [f"{at}: no meaning for line {line.key} {fix}" for line in topic.lines if not meanings.get(line.key)]
        problems += [f"{at}: no meaning for question {q.key} {fix}" for q in topic.questions
                     if not ((questions.get(q.key) or {}).get("question") and (questions.get(q.key) or {}).get("answer"))]
    return problems


def _plan_gaps(part: Plan, p: dict, where: str, fix: str) -> list[str]:
    problems = [f"{where}: missing {k} {fix}" for k in ("title", "intro", "toolbox", "sheet", "partner", "you")
                if not p.get(k)]
    functions, phrases = p.get("functions") or {}, p.get("phrases") or {}
    problems += [f"{where}: no name for function {f} {fix}" for f in part.functions if not functions.get(f)]
    problems += [f"{where}: no meaning for phrase {ph.key} {fix}" for ph in part.phrases if not phrases.get(ph.key)]
    for task in part.tasks:
        tt = (p.get("tasks") or {}).get(task.key) or {}
        at = f"{where} {task.key}"
        problems += [f"{at}: missing {k} {fix}" for k in ("title", "situation") if not tt.get(k)]
        if len(tt.get("points") or []) != len(task.points):
            problems.append(f"{at}: points need one meaning each, in the same order {fix}")
        turns = tt.get("turns") or {}
        problems += [f"{at}: no meaning for turn {t.key} {fix}" for t in task.turns
                     if not ((turns.get(t.key) or {}).get("partner") and (turns.get(t.key) or {}).get("answer"))]
    return problems


def _letter_gaps(part: Letter, p: dict, where: str, fix: str) -> list[str]:
    problems = [f"{where}: missing {k} {fix}" for k in ("title", "intro", "toolbox", "sheet", "tips") if not p.get(k)]
    register = p.get("register") or {}
    problems += [f"{where}: no name for register {r} {fix}" for r in ("formal", "informal") if not register.get(r)]
    functions, phrases = p.get("functions") or {}, p.get("phrases") or {}
    problems += [f"{where}: no name for function {f} {fix}" for f in part.functions if not functions.get(f)]
    problems += [f"{where}: no meaning for phrase {ph.key} {fix}" for ph in part.phrases if not phrases.get(ph.key)]
    for task in part.tasks:
        tt = (p.get("tasks") or {}).get(task.key) or {}
        at = f"{where} {task.key}"
        problems += [f"{at}: missing {k} {fix}" for k in ("title", "situation") if not tt.get(k)]
        if len(tt.get("points") or []) != len(task.points):
            problems.append(f"{at}: points need one meaning each, in the same order {fix}")
        lines = tt.get("letter") or {}
        problems += [f"{at}: no meaning for line {line.key} {fix}" for line in task.letter if not lines.get(line.key)]
    return problems


def _reading_gaps(part: Reading, p: dict, where: str, fix: str) -> list[str]:
    problems = [f"{where}: missing {k} {fix}" for k in ("title", "intro") if not p.get(k)]
    for section in part.sections:
        st = (p.get("sections") or {}).get(section.key) or {}
        at = f"{where} {section.key}"
        problems += [f"{at}: missing {k} {fix}" for k in ("title", "instruction") if not st.get(k)]
        explained = st.get("items") or {}
        problems += [f"{at}: no explanation for item {i.key} {fix}" for i in section.items if not explained.get(i.key)]
    return problems


def photo_path(exam: Exam, topic: Topic) -> Path:
    return WEB_PUBLIC / exam.id / f"{topic.key}.webp"


def pictures(redo: bool = False) -> None:
    """Make the missing photos of every photo part with the local generator (free; localgen/server.py), as webp
    through ffmpeg (a photo is about 60 KB instead of 1.5 MB)."""
    import subprocess
    import tempfile

    import media

    maker = None
    for exam in all_exams().values():
        for part in exam.parts:
            if not isinstance(part, Photo):
                continue
            for topic in part.topics:
                path = photo_path(exam, topic)
                if path.exists() and not redo:
                    continue
                maker = maker or media.provider("local")
                print(f"  {path.relative_to(ROOT)}")
                image = maker.image(topic.picture, None)
                path.parent.mkdir(parents=True, exist_ok=True)
                with tempfile.TemporaryDirectory() as tmp:
                    png = Path(tmp) / "photo.png"
                    png.write_bytes(image.data)
                    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(png), "-quality", "82", str(path)],
                                   check=True)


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
        for part in exam.parts:
            if isinstance(part, Photo):
                found += [f"{exam.id} {part.key}: no photo for {t.key} (fix: py exams.py pictures)"
                          for t in part.topics if not photo_path(exam, t).exists()]
    return found


if __name__ == "__main__":
    import sys

    if sys.argv[1:2] == ["pictures"]:
        pictures(redo="--redo" in sys.argv)
    else:
        raise SystemExit("usage: py exams.py pictures [--redo]")

"""What a generated file or translation was made from, as a short hash.

Every recording, picture and scene translation remembers the fingerprint of its source. When the source changes
(a question reworded, a scene rewritten, another voice in the language file), the fingerprint no longer matches
and `media` or `localize` makes that one item again. Nothing else is touched.
"""
import hashlib
import json

from models import Scene, Story
from speakable import speakable

# Part of every recording's fingerprint: changing the format (or its bit rate) remakes all audio.
AUDIO_FORMAT = "mp3-64"


def _hash(*parts) -> str:
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]


def _said(texts: list[str], voice: dict) -> list:
    """
    What the voice reads, when that differs from the text (numbers written out, speakable.py). Only then is it part
    of the fingerprint: a recording with a number in it is made again once, every other recording keeps its print.
    """
    said = [speakable(t, voice["language"]) for t in texts]
    return ["said", said] if said != texts else []


def _for(kind: str, voice: dict) -> dict:
    """
    The part of the voice a recording of this kind depends on. `words` (the settings for single words and phrases)
    only touches words: changing it must not remake every story and question.
    """
    return voice if kind == "word" else {k: v for k, v in voice.items() if k != "words"}


def narration(scene: Scene, voice: dict) -> str:
    """A scene's audio: its sentences with their emotions, spoken by this voice."""
    lines = [line.model_dump() for line in scene.voice]
    said = _said([line["text"] for line in lines] or [scene.text], voice)
    return _hash("narration", scene.text, lines, _for("narration", voice), AUDIO_FORMAT, *said)


def spoken(text: str, kind: str, voice: dict) -> str:
    """A question or a single word, spoken by this voice."""
    return _hash(kind, text, _for(kind, voice), AUDIO_FORMAT, *_said([text], voice))


def picture(prompt: str) -> str:
    """A scene image or a core-word picture. The provider is a choice per run, not part of the source."""
    return _hash("picture", prompt)


def scene_source(scene: Scene) -> str:
    """What a scene translation is made from: the text and the tappable words."""
    return _hash("scene", scene.text, [e.word for e in scene.glossary])


def summary_source(story: Story) -> str:
    return _hash("summary", story.summary)

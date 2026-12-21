"""Every product, read from content/products/<slug>.yaml: something a learner can get on top of an edition.

A product has a kind (what the app does with it) and content of that kind. A product of a kind that exists needs only
its file and its content; a new kind needs code once (docs/producten.md). `sync` writes the products table (the
database decides who may read a product's content) and web/lib/products.json (what the app shows).
"""
import json
import re
from functools import cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, field_validator, model_validator

import editions
import yamlio

ROOT = Path(__file__).parent.parent
PRODUCTS = ROOT / "content" / "products"
WEB_FILE = ROOT / "web" / "lib" / "products.json"

Status = Literal["draft", "coming", "live"]
# What the app can do with a product. stories: published stories with one of the product's tags, only for owners.
# membership (Plus): everything of its target languages without limits; without it the `free` limits apply.
# exam: the full training of its `exams`; without it (or the membership of the exam's language) only the first
# `free_items` of every part are open. phrases is planned: such a product can be draft or coming, not yet live.
Kind = Literal["stories", "membership", "phrases", "exam"]
BUILT: set[str] = {"stories", "membership", "exam"}


class Price(BaseModel):
    amount: int                                   # in cents: 1900 = 19,00
    currency: Literal["eur"] = "eur"
    interval: Literal["month", "year"] | None = None   # None: paid once
    # The normal price during an offer (in cents): the app shows it struck through next to `amount` until the
    # product's `offer_until` has passed. Whoever subscribes at the offer keeps it: Stripe never moves a running
    # subscription to a new price (docs/plus.md, "Introductieprijs").
    was: int | None = None


class Text(BaseModel):
    """What the learner reads, in one base language."""
    title: str
    text: str            # one or two lines: what it gives
    icon: str = "🎁"
    # What you get, one line each (the product page and the landing page list them). A membership's lines may say
    # {stories}, {phrases}, {words} and {levels}: what its target language has now, counted by sync, so they grow by themselves.
    perks: list[str] = []


class Free(BaseModel):
    """
    What a learner without the membership gets of its target languages (docs/plus.md). Per level the first stories
    and phrases (in learning order). Never a limit per day: how long someone studies is up to them.
    """
    stories_per_level: int = 2
    stories_also: list[str] = []   # stories (slugs) that are free besides those, whatever their place in the order
    phrases_per_level: int = 10
    phrases_per_topic: int = 5     # and per level the first of every topic (phrases.TOPICS): a taste of a topic video
    words_per_level: int = 50      # the word trainer (words.py), the same way: per level the first words,
    words_per_topic: int = 5       # and the first few of every topic. No limit per day on new phrases or words:
                                   # whoever wants to learn more today can (the free part is per level).


class Product(BaseModel):
    slug: str
    status: Status
    kind: Kind
    editions: list[str]                           # where it is offered
    tracks: list[str] = []                        # tracks (of those editions) whose welcome shows it
    exams: list[str] = []                         # exams (content/exams) whose training page shows it
    visibility: Literal["everyone", "owners"] = "everyone"   # owners: invisible until someone has it
    prices: list[Price] = []                      # one or more: e.g. per month and per year
    tags: list[str] = []                          # kind stories: the stories that belong to it
    free: Free | None = None                      # kind membership: what is free without it
    free_items: int = 1                           # kind exam: per part the first items (photos, tasks, sets) that
                                                  # are free; a part without items (introducing yourself) always is
    texts: dict[str, Text]                        # per base language of its editions
    offer_until: str | None = None                # last day of an offer (2027-01-16): the prices with `was` show it

    @field_validator("slug")
    @classmethod
    def plain(cls, slug: str) -> str:
        if not re.fullmatch(r"[a-z][a-z0-9-]*", slug):
            raise ValueError("lower case letters, digits and - only")
        return slug

    @model_validator(mode="after")
    def consistent(self):
        known = editions.all_editions()
        for slug in self.editions:
            if slug not in known:
                raise ValueError(f"edition '{slug}' does not exist (content/editions)")
            if known[slug].base not in self.texts:
                raise ValueError(f"no texts in '{known[slug].base}', the base language of edition '{slug}'")
        for slug in self.free.stories_also if self.free else []:
            if not any((ROOT / "content" / "stories" / t / slug / "story.yaml").exists() for t in self.targets()):
                raise ValueError(f"free story '{slug}' does not exist (content/stories/{self.targets()})")
        tracks = {t.slug for e in self.editions for t in known[e].tracks}
        if missing := set(self.tracks) - tracks:
            raise ValueError(f"tracks {sorted(missing)} are not tracks of {self.editions}")
        import exams  # noqa: PLC0415  (only for this check)

        if missing := set(self.exams) - set(exams.all_exams()):
            raise ValueError(f"exams {sorted(missing)} do not exist (content/exams)")
        if self.status == "live" and not self.prices:
            raise ValueError("a live product needs a price")
        if self.kind == "membership":
            if not self.free:
                raise ValueError("kind membership needs `free`: what learners get without it")
            # Nobody may meet the limits without being offered the way past them.
            missing = [e.slug for e in known.values() if e.target in self.targets() and e.slug not in self.editions]
            if missing:
                raise ValueError(f"a membership covers whole target languages: add editions {missing}")
        if self.kind == "exam" and not self.exams:
            raise ValueError("kind exam needs `exams`: the training it opens")
        offers = [p for p in self.prices if p.was is not None]
        if offers and not self.offer_until:
            raise ValueError("a price with `was` needs `offer_until`: the last day of the offer")
        if self.offer_until and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", self.offer_until):
            raise ValueError("offer_until is a date: 2027-01-16")
        if any(p.was <= p.amount for p in offers):
            raise ValueError("`was` is the normal price: higher than `amount`")
        if self.status == "live" and self.kind not in BUILT:
            raise ValueError(f"kind '{self.kind}' is not built yet: it can be draft or coming, not live")
        if self.kind == "stories" and not self.tags:
            raise ValueError("kind stories needs tags: the stories that belong to it")
        return self

    def targets(self) -> set[str]:
        known = editions.all_editions()
        return {known[e].target for e in self.editions}


@cache
def all_products() -> dict[str, Product]:
    products = {}
    for path in sorted(PRODUCTS.glob("*.yaml")):
        try:
            product = Product.model_validate(yamlio.load(path))
        except SystemExit:
            raise
        except Exception as e:
            raise SystemExit(f"{path.relative_to(ROOT)}: {e}")
        if product.slug != path.stem:
            raise SystemExit(f"{path.relative_to(ROOT)}: slug '{product.slug}' must match the file name")
        products[product.slug] = product
    # One membership per target language: it decides what is free there.
    members: dict[str, str] = {}
    for p in products.values():
        if p.kind == "membership":
            for target in p.targets():
                if target in members:
                    raise SystemExit(f"memberships '{members[target]}' and '{p.slug}' both cover '{target}'")
                members[target] = p.slug
    # A story belongs to at most one product.
    seen: dict[tuple[str, str], str] = {}
    for p in products.values():
        for target in p.targets():
            for tag in p.tags:
                if (target, tag) in seen:
                    raise SystemExit(f"products '{seen[target, tag]}' and '{p.slug}' both claim '{tag}' stories in '{target}'")
                seen[target, tag] = p.slug
    return products


def membership(target: str) -> Product | None:
    """The membership (Plus) of a target language, if it has one: then the free limits apply there."""
    return next((p for p in all_products().values() if p.kind == "membership" and target in p.targets()), None)


def counts(product: Product) -> dict | None:
    """
    How much a membership opens up now: the published stories, the phrases and the words of its target languages, and
    the levels
    they cover ("A1–B1"). Counted from the content, so a new story or phrase raises the number without a change here.
    """
    if product.kind != "membership":
        return None
    import content
    import phrases
    import words
    targets = product.targets()
    stories = [d for d in content.all_stories() if d.brief.language in targets and d.status == "published"]
    sets = {(t, level): phrases.read(t, level) for t in targets for level in phrases.LEVELS if phrases.path(t, level).exists()}
    levels = sorted({d.brief.level for d in stories} | {level for (_, level), found in sets.items() if found})
    return {
        "stories": len(stories),
        "phrases": sum(len(found) for found in sets.values()),
        "words": sum(len(found) for t in targets for found in words.all_sets(t).values()),
        "levels": f"{levels[0]}–{levels[-1]}" if len(levels) > 1 else "".join(levels),
    }


def web_json() -> str:
    data = {slug: {**p.model_dump(), "counts": counts(p)} for slug, p in all_products().items()}
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def write_web() -> bool:
    """Write web/lib/products.json; True when it changed."""
    text = web_json()
    if WEB_FILE.exists() and WEB_FILE.read_text(encoding="utf-8") == text:
        return False
    WEB_FILE.write_text(text, encoding="utf-8", newline="\n")
    return True

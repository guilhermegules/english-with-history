#!/usr/bin/env python3
"""Generate regional English narration MP3s and synced segment timestamps for Inglês com História.

Reads story MDX files from ``src/content/stories/<country>/<slug>.mdx``, validates their
YAML frontmatter and segment list, and synthesizes regional audio via Microsoft Edge TTS:

  - ``en-CA`` -> ``en-CA-LiamNeural``
  - ``en-US`` -> ``en-US-GuyNeural``
  - ``en-GB`` -> ``en-GB-SoniaNeural``

Outputs per story:
  - ``public/audio/<country>/<slug>.mp3``
  - ``public/audio/<country>/<slug>.json``  (``[{"id": "seg-1", "start": 0.0, "end": 7.4}, ...]``)

Usage:
  python scripts/generate-audio.py --dry-run
  python scripts/generate-audio.py --story ca/maple-leaf-and-beaver --dry-run
  python scripts/generate-audio.py --story ca/maple-leaf-and-beaver
  python scripts/generate-audio.py
"""

from __future__ import annotations

import argparse
import asyncio
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

try:
    import yaml  # type: ignore[import-untyped]
except ImportError:
    yaml = None

REPO_ROOT = Path(__file__).resolve().parent.parent
STORIES_DIR = REPO_ROOT / "src" / "content" / "stories"
AUDIO_OUT_DIR = REPO_ROOT / "public" / "audio"

VOICE_MAP: dict[str, str] = {
    "en-CA": "en-CA-LiamNeural",
    "en-US": "en-US-GuyNeural",
    "en-GB": "en-GB-SoniaNeural",
}

VALID_COUNTRIES = {"CA", "US", "UK"}

VTT_TIMESTAMP_RE = re.compile(
    r"(?P<start>\d{2}:\d{2}:\d{2}[.,]\d{3})\s*-->\s*(?P<end>\d{2}:\d{2}:\d{2}[.,]\d{3})"
)


@dataclass
class SegmentSpec:
    id: str
    start: float
    end: float
    en: str
    pt: str


@dataclass
class StorySpec:
    key: str  # e.g. "ca/maple-leaf-and-beaver"
    source_path: Path
    title: str
    country: str
    accent: str
    voice: str
    audio_path: Path
    timestamps_path: Path
    segments: list[SegmentSpec]


def extract_frontmatter(raw_text: str, source_path: Path) -> str:
    """Extract raw YAML frontmatter delimited by ``---`` lines."""
    lines = raw_text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError(f"{source_path}: missing opening '---' YAML frontmatter delimiter.")

    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            return "\n".join(lines[1:idx])

    raise ValueError(f"{source_path}: missing closing '---' YAML frontmatter delimiter.")


def _unquote_yaml_scalar(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
        inner = value[1:-1]
        if value[0] == '"':
            inner = inner.replace('\\"', '"').replace("\\n", "\n")
        else:
            inner = inner.replace("''", "'")
        return inner
    return value


def _parse_frontmatter_fallback(frontmatter_text: str) -> dict[str, Any]:
    """Minimal stdlib YAML parser for story frontmatter when PyYAML is not installed."""
    data: dict[str, Any] = {}
    segments: list[dict[str, Any]] = []
    in_segments = False
    current_segment: dict[str, Any] | None = None

    for raw_line in frontmatter_text.splitlines():
        if not raw_line.strip() or raw_line.lstrip().startswith("#"):
            continue

        indent = len(raw_line) - len(raw_line.lstrip(" "))
        stripped = raw_line.strip()

        if indent == 0:
            if in_segments and current_segment is not None:
                segments.append(current_segment)
                current_segment = None
            in_segments = False

            if ":" not in stripped:
                continue
            key, _, val = stripped.partition(":")
            key = key.strip()
            val = val.strip()
            if key == "segments" and not val:
                in_segments = True
            elif val:
                data[key] = _unquote_yaml_scalar(val)
        elif in_segments:
            if stripped.startswith("- "):
                if current_segment is not None:
                    segments.append(current_segment)
                current_segment = {}
                item_content = stripped[2:].strip()
                if ":" in item_content:
                    k, _, v = item_content.partition(":")
                    current_segment[k.strip()] = _parse_segment_scalar(k.strip(), v.strip())
            elif current_segment is not None and ":" in stripped:
                k, _, v = stripped.partition(":")
                current_segment[k.strip()] = _parse_segment_scalar(k.strip(), v.strip())

    if in_segments and current_segment is not None:
        segments.append(current_segment)

    if segments:
        data["segments"] = segments

    return data


def _parse_segment_scalar(key: str, raw_val: str) -> Any:
    if key in ("start", "end"):
        try:
            return float(raw_val)
        except ValueError:
            return raw_val
    return _unquote_yaml_scalar(raw_val)


def parse_frontmatter(raw_text: str, source_path: Path, *, allow_fallback: bool) -> dict[str, Any]:
    frontmatter_text = extract_frontmatter(raw_text, source_path)

    if yaml is not None:
        parsed = yaml.safe_load(frontmatter_text)
        if not isinstance(parsed, dict):
            raise ValueError(f"{source_path}: YAML frontmatter must be a mapping.")
        return parsed

    if not allow_fallback:
        raise RuntimeError(
            "PyYAML is required to parse story frontmatter. "
            "Install dependencies with:\n  pip install -r scripts/requirements.txt"
        )

    return _parse_frontmatter_fallback(frontmatter_text)


def load_story(source_path: Path, *, allow_fallback: bool) -> StorySpec:
    raw_text = source_path.read_text(encoding="utf-8")
    data = parse_frontmatter(raw_text, source_path, allow_fallback=allow_fallback)

    country = str(data.get("country", "")).strip().upper()
    if country not in VALID_COUNTRIES:
        raise ValueError(
            f"{source_path}: invalid or missing 'country' ({country!r}); "
            f"expected one of {sorted(VALID_COUNTRIES)}."
        )

    accent = str(data.get("accent", "")).strip()
    if accent not in VOICE_MAP:
        raise ValueError(
            f"{source_path}: unsupported 'accent' ({accent!r}); "
            f"expected one of {sorted(VOICE_MAP.keys())}."
        )

    raw_segments = data.get("segments")
    if not isinstance(raw_segments, list) or not raw_segments:
        raise ValueError(f"{source_path}: 'segments' must be a non-empty list.")

    segments: list[SegmentSpec] = []
    seen_ids: set[str] = set()
    for idx, item in enumerate(raw_segments, start=1):
        if not isinstance(item, dict):
            raise ValueError(f"{source_path}: segment #{idx} must be a mapping.")

        seg_id = str(item.get("id", "")).strip()
        en_text = str(item.get("en", "")).strip()
        pt_text = str(item.get("pt", "")).strip()

        if not seg_id:
            raise ValueError(f"{source_path}: segment #{idx} is missing 'id'.")
        if seg_id in seen_ids:
            raise ValueError(f"{source_path}: duplicate segment id {seg_id!r}.")
        seen_ids.add(seg_id)

        if not en_text:
            raise ValueError(f"{source_path}: segment {seg_id!r} is missing 'en' text.")
        if not pt_text:
            raise ValueError(f"{source_path}: segment {seg_id!r} is missing 'pt' text.")

        try:
            start = float(item["start"])
            end = float(item["end"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(
                f"{source_path}: segment {seg_id!r} must have numeric 'start' and 'end'."
            ) from exc

        if start < 0 or end <= start:
            raise ValueError(
                f"{source_path}: segment {seg_id!r} has invalid range ({start} -> {end})."
            )

        segments.append(SegmentSpec(id=seg_id, start=start, end=end, en=en_text, pt=pt_text))

    country_lower = country.lower()
    slug = source_path.stem
    story_key = f"{country_lower}/{slug}"

    audio_path = AUDIO_OUT_DIR / country_lower / f"{slug}.mp3"
    timestamps_path = AUDIO_OUT_DIR / country_lower / f"{slug}.json"

    return StorySpec(
        key=story_key,
        source_path=source_path,
        title=str(data.get("title", slug)).strip(),
        country=country,
        accent=accent,
        voice=VOICE_MAP[accent],
        audio_path=audio_path,
        timestamps_path=timestamps_path,
        segments=segments,
    )


def discover_stories(story_filter: str | None, *, allow_fallback: bool) -> list[StorySpec]:
    if not STORIES_DIR.exists():
        raise FileNotFoundError(f"Stories directory not found: {STORIES_DIR}")

    mdx_files = sorted(STORIES_DIR.rglob("*.mdx"))
    stories: list[StorySpec] = []

    normalized_filter = (
        story_filter.strip().replace("\\", "/").strip("/").removesuffix(".mdx").lower()
        if story_filter
        else None
    )

    for path in mdx_files:
        story = load_story(path, allow_fallback=allow_fallback)
        if normalized_filter and story.key != normalized_filter:
            continue
        stories.append(story)

    if normalized_filter and not stories:
        available = [
            f"{p.parent.name.lower()}/{p.stem}" for p in mdx_files
        ]
        raise ValueError(
            f"No story matched '--story {story_filter}'. "
            f"Available stories: {', '.join(available) or '(none)'}"
        )

    return stories


def vtt_timestamp_to_seconds(ts: str) -> float:
    """Convert a WebVTT/SRT timestamp (HH:MM:SS.mmm or HH:MM:SS,mmm) to seconds."""
    normalized = ts.replace(",", ".")
    hours, minutes, seconds = normalized.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def parse_vtt_cues(vtt_text: str) -> list[tuple[float, float]]:
    """Parse ``start --> end`` cue intervals in seconds from WebVTT or SRT output."""
    cues: list[tuple[float, float]] = []
    for match in VTT_TIMESTAMP_RE.finditer(vtt_text):
        start_s = vtt_timestamp_to_seconds(match.group("start"))
        end_s = vtt_timestamp_to_seconds(match.group("end"))
        if end_s >= start_s:
            cues.append((start_s, end_s))
    return cues


def _submaker_to_vtt(submaker: Any) -> str:
    """Extract WebVTT/SRT text across edge-tts v6 and v7 SubMaker APIs."""
    if hasattr(submaker, "generate_subs"):
        return str(submaker.generate_subs())
    if hasattr(submaker, "get_vtt"):
        return str(submaker.get_vtt())
    if hasattr(submaker, "get_srt"):
        return str(submaker.get_srt())
    return ""


async def synthesize_segment(
    edge_tts: Any, text: str, voice: str
) -> tuple[bytes, float]:
    """Synthesize a single segment and return ``(mp3_bytes, exact_duration_seconds)``."""
    communicate = edge_tts.Communicate(text=text, voice=voice)
    submaker = edge_tts.SubMaker()

    audio_chunks: list[bytes] = []
    max_boundary_end_s = 0.0

    async for chunk in communicate.stream():
        chunk_type = chunk.get("type")
        if chunk_type == "audio":
            audio_chunks.append(chunk["data"])
        elif chunk_type in ("WordBoundary", "SentenceBoundary"):
            offset_ticks = chunk.get("offset", 0)
            duration_ticks = chunk.get("duration", 0)
            boundary_end_s = (offset_ticks + duration_ticks) / 10_000_000.0
            if boundary_end_s > max_boundary_end_s:
                max_boundary_end_s = boundary_end_s

            if hasattr(submaker, "feed"):
                submaker.feed(chunk)
            elif hasattr(submaker, "create_sub"):
                submaker.create_sub((offset_ticks, duration_ticks), chunk.get("text", ""))

    vtt_text = _submaker_to_vtt(submaker)
    cues = parse_vtt_cues(vtt_text)
    cue_end_s = max((end for _, end in cues), default=0.0)

    duration_s = max(cue_end_s, max_boundary_end_s)
    if duration_s <= 0.0:
        raise RuntimeError(
            f"Could not determine audio duration from TTS cues for segment text: {text[:60]!r}"
        )

    return b"".join(audio_chunks), duration_s


async def generate_story_audio(edge_tts: Any, story: StorySpec) -> None:
    """Synthesize all segments for a story, concatenate MP3 audio, and write JSON timestamps."""
    combined_audio = bytearray()
    timestamps: list[dict[str, Any]] = []
    cursor_s = 0.0

    for segment in story.segments:
        mp3_bytes, duration_s = await synthesize_segment(edge_tts, segment.en, story.voice)
        start_s = round(cursor_s, 3)
        end_s = round(cursor_s + duration_s, 3)

        combined_audio.extend(mp3_bytes)
        timestamps.append({"id": segment.id, "start": start_s, "end": end_s})
        cursor_s += duration_s

    story.audio_path.parent.mkdir(parents=True, exist_ok=True)
    story.audio_path.write_bytes(bytes(combined_audio))

    story.timestamps_path.parent.mkdir(parents=True, exist_ok=True)
    story.timestamps_path.write_text(
        json.dumps(timestamps, indent=2) + "\n",
        encoding="utf-8",
    )


def print_dry_run_summary(stories: list[StorySpec]) -> None:
    print(f"Inglês com História — Audio Generation Dry Run ({len(stories)} story/stories)")
    print("-" * 72)
    for story in stories:
        rel_audio = story.audio_path.relative_to(REPO_ROOT).as_posix()
        rel_json = story.timestamps_path.relative_to(REPO_ROOT).as_posix()
        print(f"Story:      {story.key} ({story.title})")
        print(f"Accent:     {story.accent} -> Voice: {story.voice}")
        print(f"Segments:   {len(story.segments)} validated")
        print(f"Audio out:  {rel_audio}")
        print(f"Timestamps: {rel_json}")
        print("-" * 72)


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate regional English MP3 narration and synced segment timestamps."
    )
    parser.add_argument(
        "--story",
        type=str,
        default=None,
        help="Optional single-story filter in '<country>/<slug>' format (e.g. ca/maple-leaf-and-beaver).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate story MDX frontmatter and print voice/output paths without calling Edge TTS.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    if yaml is None and args.dry_run:
        print(
            "Note: PyYAML is not installed; using built-in frontmatter parser for --dry-run.\n"
            "Install full audio dependencies with: pip install -r scripts/requirements.txt\n"
        )

    try:
        stories = discover_stories(args.story, allow_fallback=args.dry_run)
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    if not stories:
        print("No story MDX files found in src/content/stories/.", file=sys.stderr)
        return 1

    if args.dry_run:
        print_dry_run_summary(stories)
        return 0

    try:
        import edge_tts  # type: ignore[import-untyped]
    except ImportError:
        print(
            "Error: 'edge-tts' is not installed.\n"
            "Install the audio generation dependencies with:\n"
            "  pip install -r scripts/requirements.txt",
            file=sys.stderr,
        )
        return 1

    async def _run_all() -> None:
        for story in stories:
            rel_audio = story.audio_path.relative_to(REPO_ROOT).as_posix()
            rel_json = story.timestamps_path.relative_to(REPO_ROOT).as_posix()
            print(
                f"Generating [{story.key}] with {story.voice} "
                f"({len(story.segments)} segments)..."
            )
            await generate_story_audio(edge_tts, story)
            print(f"  -> Wrote {rel_audio}")
            print(f"  -> Wrote {rel_json}")

    try:
        asyncio.run(_run_all())
    except Exception as exc:
        print(f"Audio generation failed: {exc}", file=sys.stderr)
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

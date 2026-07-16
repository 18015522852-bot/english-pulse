import json
import re
import sys
import time
from difflib import SequenceMatcher
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "src" / "data" / "official-catalog.json"
CAPTIONS_PATH = ROOT / "src" / "data" / "official-captions.json"
WORD_RE = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?|\d+(?:[.,]\d+)?")
SPEAKER_PREFIX_RE = re.compile(
    r"^(?:Neil|Becca|Beth|Phil|Georgina|Rob|Sam|Sian|Catherine|Dan|"
    r"William|Alice|Tim|Sophie|Finn|Feifei|Roy|Colin|Helen|Jennifer|"
    r"Pippa|Imran|Callum|Tom|Sarah|Rachel|Meredith Glaser|Martin Tillman)\s+"
)


def request_bytes(url):
    request = Request(url, headers={"User-Agent": "EnglishPulseTranscript/1.0"})
    with urlopen(request, timeout=45) as response:
        return response.read()


def request_text(url):
    return request_bytes(url).decode("utf-8", errors="replace")


def transcript_url(source_page):
    page = request_text(source_page)
    match = re.search(
        r'href="(https?://downloads\.bbc\.co\.uk/[^"]+_transcript\.pdf)"',
        page,
        re.IGNORECASE,
    )
    if not match:
        raise RuntimeError("Official transcript PDF link was not found.")
    return match.group(1)


def pdf_transcript(source_page):
    import io

    reader = PdfReader(io.BytesIO(request_bytes(transcript_url(source_page))))
    bodies = []
    for page in reader.pages:
        text = page.extract_text() or ""
        body = re.split(r"Page\s+\d+\s+of\s+\d+\s*", text, maxsplit=1)
        if len(body) < 2:
            continue
        body = re.split(r"\bVOCABULARY\b", body[1], maxsplit=1)[0]
        bodies.append(body)
    text = " ".join(bodies)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) < 120:
        raise RuntimeError("Official transcript PDF did not contain enough text.")
    return text


def split_caption_text(transcript, max_words=20):
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", transcript)
    lines = []
    for sentence in sentences:
        sentence = SPEAKER_PREFIX_RE.sub("", sentence.strip())
        if not sentence:
            continue
        words = sentence.split()
        while len(words) > max_words:
            lines.append(" ".join(words[:max_words]))
            words = words[max_words:]
        if words:
            lines.append(" ".join(words))
    return lines


def words(value):
    return [token.lower() for token in WORD_RE.findall(value)]


def asr_word_timeline(captions):
    result = []
    for caption in captions:
        tokens = words(caption.get("en", ""))
        if not tokens:
            continue
        start = float(caption["start"])
        end = float(caption["end"])
        length = max(end - start, 0.1)
        for index, token in enumerate(tokens):
            token_start = start + length * index / len(tokens)
            token_end = start + length * (index + 1) / len(tokens)
            result.append((token, token_start, token_end))
    return result


def assign_timecodes(lines, asr_captions, duration):
    source_timeline = asr_word_timeline(asr_captions)
    source_words = [token for token, _, _ in source_timeline]
    line_words = [words(line) for line in lines]
    target_words = [word for line in line_words for word in line]
    matcher = SequenceMatcher(None, target_words, source_words, autojunk=False)
    matched = {}
    for block in matcher.get_matching_blocks():
        for offset in range(block.size):
            matched[block.a + offset] = source_timeline[block.b + offset][1:]

    offsets = []
    cursor = 0
    for line in line_words:
        offsets.append((cursor, cursor + len(line)))
        cursor += len(line)

    output = []
    previous_start = 0.0
    previous_end = 0.0
    for line, (from_index, to_index) in zip(lines, offsets):
        anchors = [matched[index] for index in range(from_index, to_index) if index in matched]
        fallback_start = duration * from_index / max(1, len(target_words))
        fallback_end = duration * to_index / max(1, len(target_words))
        start = anchors[0][0] if anchors else fallback_start
        end = anchors[-1][1] if anchors else fallback_end
        start = max(previous_start, min(duration - 0.35, start))
        end = max(start + 0.35, min(duration, end))
        if output and start < previous_end:
            start = previous_end
            end = max(start + 0.35, end)
        end = min(duration, end)
        if end <= start:
            continue
        output.append(
            {
                "start": round(start, 2),
                "end": round(end, 2),
                "en": line,
            }
        )
        previous_start = start
        previous_end = end
    return output


def translate_text(text):
    query = urlencode(
        {
            "client": "gtx",
            "sl": "en",
            "tl": "zh-CN",
            "dt": "t",
            "q": text,
        }
    )
    for attempt in range(4):
        try:
            payload = json.loads(
                request_text("https://translate.googleapis.com/translate_a/single?" + query)
            )
            translated = "".join(part[0] for part in payload[0] if part and part[0]).strip()
            if translated:
                return translated
        except Exception:
            if attempt == 3:
                raise
            time.sleep(attempt + 1)
    raise RuntimeError("Translation response was empty.")


def translate_captions(captions):
    translated = []
    for index in range(0, len(captions), 12):
        group = captions[index : index + 12]
        source = "<br>".join(item["en"] for item in group)
        result = translate_text(source)
        pieces = [piece.strip() for piece in re.split(r"<br\s*/?>", result, flags=re.I)]
        if len(pieces) != len(group) or not all(pieces):
            pieces = [translate_text(item["en"]) for item in group]
        translated.extend(pieces)
    for caption, zh in zip(captions, translated):
        caption["zh"] = zh if re.search(r"[\u4e00-\u9fff]", zh) else "专有名词：" + caption["en"]


def convert(source, current):
    transcript = pdf_transcript(source["sourcePage"])
    lines = split_caption_text(transcript)
    captions = assign_timecodes(lines, current, source["duration"])
    if len(captions) < 10:
        raise RuntimeError("Too few aligned captions from official transcript.")
    translate_captions(captions)
    return captions


def main():
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8-sig"))
    captions = json.loads(CAPTIONS_PATH.read_text(encoding="utf-8-sig"))
    selected = catalog["podcasts"]
    if len(sys.argv) == 2:
        selected = [item for item in selected if item["id"] == sys.argv[1]]
        if not selected:
            raise SystemExit("Unknown podcast id.")
    updates = {}
    for index, source in enumerate(selected, start=1):
        current = captions.get(source["id"], [])
        if not current:
            raise RuntimeError(source["id"] + ": missing time-coded source captions.")
        print(f"[{index}/{len(selected)}] {source['id']}: importing official transcript")
        updates[source["id"]] = convert(source, current)
    CAPTIONS_PATH.write_text(
        json.dumps({**captions, **updates}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Imported {len(updates)} BBC official transcripts with aligned bilingual captions.")


if __name__ == "__main__":
    main()

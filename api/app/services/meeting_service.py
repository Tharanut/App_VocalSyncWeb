import re

def parse_transcript(raw: str) -> list[dict]:
    """แปลง plain text transcript → list of lines"""
    lines = []
    for i, line in enumerate(raw.splitlines()):
        line = line.strip()
        if not line:
            continue
        m = re.match(r"^([A-Za-zก-๙ .'\-]{1,40}):\s*(.+)$", line)
        if m:
            lines.append({"speaker": m.group(1).strip(), "timestamp_label": None, "content": m.group(2).strip()})
        else:
            lines.append({"speaker": None, "timestamp_label": None, "content": line})
    return lines


def get_snippet(text: str, q: str, ctx: int = 80) -> str:
    if not q or not q.strip():
        return text[:160] + ("…" if len(text) > 160 else "")
    idx = text.lower().find(q.strip().lower())
    if idx < 0:
        return text[:160] + ("…" if len(text) > 160 else "")
    start = max(0, idx - ctx)
    end = min(len(text), idx + len(q) + ctx)
    return ("…" if start > 0 else "") + text[start:end] + ("…" if end < len(text) else "")

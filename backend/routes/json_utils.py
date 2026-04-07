import json
from typing import Any

from llm_engine import ask_llm


def _strip_code_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    cleaned = cleaned.replace("```json", "").replace("```", "").strip()
    return cleaned


def _extract_balanced_json(cleaned: str) -> str:
    start_positions = [position for position in (cleaned.find("{"), cleaned.find("[")) if position != -1]
    if not start_positions:
        raise json.JSONDecodeError("No JSON object or array found", cleaned, 0)

    start_index = min(start_positions)
    opening = cleaned[start_index]
    closing = "}" if opening == "{" else "]"
    depth = 0
    in_string = False
    escaped = False

    for index in range(start_index, len(cleaned)):
        char = cleaned[index]

        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
            continue

        if char == '"':
            in_string = True
            continue

        if char == opening:
            depth += 1
        elif char == closing:
            depth -= 1
            if depth == 0:
                return cleaned[start_index:index + 1]

    raise json.JSONDecodeError("Unbalanced JSON output", cleaned, start_index)


def extract_json_payload(raw_text: str) -> Any:
    cleaned = _strip_code_fences(raw_text)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        candidate = _extract_balanced_json(cleaned)
        return json.loads(candidate)


def extract_json_payload_with_repair(
    raw_text: str,
    *,
    system_prompt: str,
    user_message: str,
    schema_hint: str,
) -> Any:
    try:
        return extract_json_payload(raw_text)
    except json.JSONDecodeError:
        repair_system_prompt = (
            "You are a JSON repair assistant. Convert the provided content into valid JSON only. "
            "Do not add markdown, commentary, or code fences."
        )
        repair_user_message = (
            f"Original system prompt:\n{system_prompt}\n\n"
            f"Original user message:\n{user_message}\n\n"
            f"Expected schema:\n{schema_hint}\n\n"
            f"Model output to repair:\n{raw_text}"
        )

        repaired_text = ask_llm(repair_system_prompt, repair_user_message)
        return extract_json_payload(repaired_text)
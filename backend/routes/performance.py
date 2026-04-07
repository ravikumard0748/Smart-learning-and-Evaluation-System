import json

from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

performance_bp = Blueprint("performance", __name__)


@performance_bp.route("/api/performance-summary", methods=["POST"])
def performance_summary():
    data = request.get_json(silent=True) or {}
    scores = data.get("scores", [])

    if not isinstance(scores, list) or not scores:
        return jsonify({"error": "scores must be a non-empty list"}), 400

    system_prompt = (
        "You are an academic performance analyzer. Based on these quiz scores by topic, identify strengths, "
        "weaknesses, and give specific improvement suggestions. Return ONLY valid JSON with keys strengths, "
        "weaknesses, and suggestions."
    )
    user_message = f"Quiz scores by topic: {json.dumps(scores)}"

    try:
        raw = ask_llm(system_prompt, user_message)
        summary = extract_json_payload_with_repair(
            raw,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint="JSON object with strengths, weaknesses, suggestions",
        )
        return jsonify({"summary": summary})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

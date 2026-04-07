from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

evaluate_bp = Blueprint("evaluate", __name__)


@evaluate_bp.route("/api/evaluate-answer", methods=["POST"])
def evaluate_answer():
    data = request.get_json(silent=True) or {}
    question = data.get("question")
    student_answer = data.get("student_answer")

    if not question or student_answer is None:
        return jsonify({"error": "question and student_answer are required"}), 400

    system_prompt = (
        "You are a strict but fair examiner. Evaluate the student's answer for the given question. "
        "Return JSON with: score (0-10), feedback, correct_explanation, grade (A/B/C/D/F)."
    )
    user_message = f"Question: {question}\nStudent answer: {student_answer}"

    try:
        raw = ask_llm(system_prompt, user_message)
        result = extract_json_payload_with_repair(
            raw,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint="JSON object with score, feedback, correct_explanation, grade",
        )
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

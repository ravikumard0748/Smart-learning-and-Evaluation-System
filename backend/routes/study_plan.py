from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

study_plan_bp = Blueprint("study_plan", __name__)


@study_plan_bp.route("/api/study-plan", methods=["POST"])
def generate_study_plan():
    data = request.get_json(silent=True) or {}
    subject = data.get("subject")
    weak_topics = data.get("weak_topics")
    hours_per_day = data.get("hours_per_day")

    if not subject or weak_topics is None or hours_per_day is None:
        return jsonify({"error": "subject, weak_topics, and hours_per_day are required"}), 400

    system_prompt = (
        f"You are an academic counselor. Create a personalized 7-day study plan for a student studying '{subject}' "
        f"who is weak in '{weak_topics}' with {hours_per_day} hours/day available. Return ONLY valid JSON with keys: "
        "subject, weak_topics, hours_per_day, days. Each item in days should include day, focus, tasks, and goal."
    )
    user_message = (
        f"Subject: {subject}\n"
        f"Weak topics: {weak_topics}\n"
        f"Hours per day: {hours_per_day}\n"
        "Return a 7-day structured plan."
    )

    try:
        raw = ask_llm(system_prompt, user_message)
        plan = extract_json_payload_with_repair(
            raw,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint="JSON object with subject, weak_topics, hours_per_day, days[] containing day, focus, tasks, goal",
        )
        return jsonify({"study_plan": plan})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

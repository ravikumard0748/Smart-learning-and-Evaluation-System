from flask import Blueprint, jsonify, request

from llm_engine import ask_llm

tutor_bp = Blueprint("tutor", __name__)


@tutor_bp.route("/api/ask-tutor", methods=["POST"])
def ask_tutor():
    data = request.get_json(silent=True) or {}
    question = data.get("question")
    chat_history = data.get("chat_history", [])

    if not question:
        return jsonify({"error": "question is required"}), 400

    system_prompt = (
        "You are a patient and knowledgeable tutor for school and college students. "
        "Explain concepts clearly with real-world examples, step-by-step solutions, and analogies when needed."
    )

    history_text = []
    for item in chat_history:
        role = item.get("role", "user")
        content = item.get("content", "")
        history_text.append(f"{role.title()}: {content}")

    user_message = "\n".join(history_text + [f"Student: {question}"])

    try:
        answer = ask_llm(system_prompt, user_message)
        return jsonify({"answer": answer})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

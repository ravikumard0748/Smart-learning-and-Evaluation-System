from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

quiz_bp = Blueprint("quiz", __name__)


def _fallback_quiz(topic: str, difficulty: str, num_questions: int):
    difficulty = (difficulty or "Medium").strip().title()
    templates = [
        (
            f"What is the most important idea related to {topic} at a {difficulty} level?",
            [
                f"Understanding the core concepts of {topic}",
                f"Memorizing unrelated facts about {topic}",
                f"Ignoring examples and practice",
                f"Studying only the hardest problems first",
            ],
            f"Understanding the core concepts of {topic}",
            f"At {difficulty} level, a strong grasp of the core ideas behind {topic} is the best foundation before moving to advanced questions.",
        ),
        (
            f"Which approach helps most when learning {topic} at a {difficulty} level?",
            [
                "Practice with examples and self-checking",
                "Skip practice and only read once",
                "Focus only on memorizing answers",
                "Avoid reviewing mistakes",
            ],
            "Practice with examples and self-checking",
            f"Consistent practice and reviewing mistakes improve understanding of {topic} more effectively than passive reading.",
        ),
        (
            f"Why is regular revision useful for {topic}?",
            [
                "It strengthens memory and understanding",
                "It makes learning slower forever",
                "It removes the need for practice",
                "It only helps in one subject",
            ],
            "It strengthens memory and understanding",
            f"Revision helps reinforce knowledge of {topic} and makes it easier to apply ideas in new questions.",
        ),
        (
            f"What should a student do after getting a question wrong in {topic}?",
            [
                "Review the explanation and retry the concept",
                "Ignore the mistake",
                "Guess a new answer without review",
                "Move on without learning why it was wrong",
            ],
            "Review the explanation and retry the concept",
            f"Checking the explanation after a mistake in {topic} turns the error into a learning opportunity.",
        ),
        (
            f"What usually improves performance in {topic} the most?",
            [
                "A mix of study, practice, and feedback",
                "Only reading headlines",
                "Studying with no review",
                "Doing random questions without learning the topic",
            ],
            "A mix of study, practice, and feedback",
            f"A balanced cycle of study, practice, and feedback gives the best improvement in {topic}.",
        ),
    ]

    questions = []
    for index in range(num_questions):
        question, options, correct_answer, explanation = templates[index % len(templates)]
        questions.append(
            {
                "question": question,
                "options": options,
                "correct_answer": correct_answer,
                "explanation": explanation,
                "topic": topic,
                "subtopic": "General",
            }
        )
    return questions


@quiz_bp.route("/api/generate-quiz", methods=["POST"])
def generate_quiz():
    data = request.get_json(silent=True) or {}
    topic = data.get("topic")
    difficulty = data.get("difficulty", "Medium")
    num_questions = int(data.get("num_questions", 5))

    if not topic:
        return jsonify({"error": "topic is required"}), 400

    system_prompt = (
        "You are an education expert. Generate MCQ questions and return ONLY a valid JSON array. "
        "Each object must have: question (string), options (array of 4 strings), correct_answer (string), explanation (string), "
        "topic (string), subtopic (string)."
    )
    user_message = f"Generate {num_questions} MCQ questions on '{topic}' at {difficulty} level."

    try:
        raw = ask_llm(system_prompt, user_message)
        questions = extract_json_payload_with_repair(
            raw,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint="JSON array of objects with question, options[4], correct_answer, explanation, topic, subtopic",
        )
        if not isinstance(questions, list):
            raise ValueError("Quiz generator did not return a JSON array")
        normalized = []
        for item in questions:
            if not isinstance(item, dict):
                continue
            normalized.append(
                {
                    "question": item.get("question", ""),
                    "options": item.get("options", []),
                    "correct_answer": item.get("correct_answer", ""),
                    "explanation": item.get("explanation", ""),
                    "topic": item.get("topic") or topic,
                    "subtopic": item.get("subtopic") or "General",
                }
            )
        return jsonify({"questions": normalized[:num_questions]})
    except Exception as exc:
        return jsonify(
            {
                "questions": _fallback_quiz(topic, difficulty, num_questions),
                "warning": f"LLM quiz generation failed; returned fallback quiz instead: {str(exc)}",
            }
        )

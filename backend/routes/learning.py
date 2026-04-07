import json
from datetime import datetime
from pathlib import Path

from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

learning_bp = Blueprint("learning", __name__)

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PROGRESS_FILE = DATA_DIR / "user_progress.json"


def _ensure_progress_store():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not PROGRESS_FILE.exists():
        PROGRESS_FILE.write_text(json.dumps({"tests": []}, indent=2), encoding="utf-8")


def _load_progress():
    _ensure_progress_store()
    try:
        payload = json.loads(PROGRESS_FILE.read_text(encoding="utf-8"))
        if not isinstance(payload, dict) or "tests" not in payload or not isinstance(payload["tests"], list):
            return {"tests": []}
        return payload
    except (json.JSONDecodeError, OSError):
        return {"tests": []}


def _save_progress(progress_payload):
    _ensure_progress_store()
    PROGRESS_FILE.write_text(json.dumps(progress_payload, indent=2), encoding="utf-8")


def _safe_accuracy(correct, total):
    if total <= 0:
        return 0.0
    return round((correct / total) * 100.0, 2)


def _fallback_learning_content(topic, include_practice_questions, num_practice_questions):
    base = {
        "topic": topic,
        "content": {
            "beginner": {
                "explanation": f"{topic} is the study of core principles, vocabulary, and simple patterns that help you build strong fundamentals.",
                "key_concepts": [
                    f"Basic definition of {topic}",
                    "Important terms and notation",
                    "Simple real-world interpretation",
                ],
                "examples": [
                    f"A simple textbook-style example explaining {topic} step by step.",
                    f"A daily-life analogy showing why {topic} matters.",
                ],
                "use_cases": [
                    "Classroom learning and exams",
                    "Solving beginner-level practical problems",
                ],
                "summary": "Start by mastering definitions and simple examples before moving to formulas or advanced methods.",
            },
            "intermediate": {
                "explanation": f"At the intermediate level, {topic} connects ideas, methods, and trade-offs so that you can solve multi-step problems confidently.",
                "key_concepts": [
                    "Method comparison",
                    "Common mistakes and corrections",
                    "Problem-solving strategy",
                ],
                "examples": [
                    f"A medium-difficulty exercise using multiple concepts in {topic}.",
                    f"A scenario analysis where different approaches to {topic} are compared.",
                ],
                "use_cases": [
                    "Assignments and competitive exams",
                    "Structured project tasks",
                ],
                "summary": "Focus on choosing the right method and validating your result with checks.",
            },
            "advanced": {
                "explanation": f"Advanced {topic} covers deeper theory, edge cases, and robust decision-making for real-world complexity.",
                "key_concepts": [
                    "Advanced patterns and edge cases",
                    "Performance or complexity considerations",
                    "Evaluation and optimization",
                ],
                "examples": [
                    f"A complex case study that applies {topic} to real constraints.",
                    f"An advanced challenge requiring analysis, interpretation, and refinement.",
                ],
                "use_cases": [
                    "Industry-grade problem solving",
                    "Research and innovation projects",
                ],
                "summary": "Treat advanced work as a cycle of hypothesis, testing, and iterative improvement.",
            },
        },
        "overall_summary": f"Learn {topic} progressively: fundamentals first, then connected methods, then advanced optimization and decision-making.",
    }

    if include_practice_questions:
        base["practice_questions"] = [
            {
                "question": f"What is the primary goal when starting to learn {topic}?",
                "options": [
                    "Understand core concepts and terminology",
                    "Memorize advanced formulas only",
                    "Skip examples and practice",
                    "Ignore mistakes during learning",
                ],
                "correct_answer": "Understand core concepts and terminology",
                "explanation": "Strong fundamentals help you understand intermediate and advanced material later.",
                "topic": topic,
                "subtopic": "Foundations",
            }
        ]

        for index in range(max(0, int(num_practice_questions) - 1)):
            base["practice_questions"].append(
                {
                    "question": f"Practice question {index + 2} on {topic}: which approach improves mastery most?",
                    "options": [
                        "Review mistakes and retry",
                        "Only read once",
                        "Guess answers without analysis",
                        "Avoid revision",
                    ],
                    "correct_answer": "Review mistakes and retry",
                    "explanation": "Learning improves when you convert errors into targeted practice.",
                    "topic": topic,
                    "subtopic": "Application",
                }
            )

    return base


def _build_detailed_feedback(test_analysis, requested_topic):
    weak_subtopics = [item["subtopic"] for item in test_analysis["weak_areas"]]

    if not weak_subtopics:
        return (
            f"Strong performance in {requested_topic}. Keep consistency by solving mixed-difficulty practice sets "
            "and reviewing one concept summary after each test."
        )

    if len(weak_subtopics) == 1:
        return f"You need to improve in topics like {weak_subtopics[0]}. Focus on concept review and short daily drills."

    joined = ", ".join(weak_subtopics[:-1]) + f" and {weak_subtopics[-1]}"
    return f"You need to improve in topics like {joined}. Prioritize targeted revision and concept-wise practice." 


def _build_adaptive_suggestions(test_analysis, requested_topic):
    weak_areas = test_analysis["weak_areas"]

    if not weak_areas:
        return {
            "revise_topics": [f"Advanced practice in {requested_topic}"],
            "additional_study_content": [
                f"Attempt case-study questions in {requested_topic}",
                "Practice time-bound quizzes to strengthen speed and accuracy",
            ],
            "practice_questions_plan": [
                "Solve 10 mixed questions tomorrow and review every mistake",
                "Take one full mock test this week",
            ],
        }

    revise_topics = [item["subtopic"] for item in weak_areas]
    additional_content = [
        f"Revise core theory for {item['subtopic']} and write a one-page summary" for item in weak_areas
    ]
    practice_plan = [
        f"Solve at least 5 targeted questions on {item['subtopic']} with explanation review" for item in weak_areas
    ]

    return {
        "revise_topics": revise_topics,
        "additional_study_content": additional_content,
        "practice_questions_plan": practice_plan,
    }


def _aggregate_topic_breakdown(responses):
    breakdown = {}
    for item in responses:
        subtopic = str(item.get("subtopic") or "General").strip() or "General"
        topic = str(item.get("topic") or "General").strip() or "General"
        key = f"{topic}::{subtopic}"

        if key not in breakdown:
            breakdown[key] = {
                "topic": topic,
                "subtopic": subtopic,
                "total": 0,
                "correct": 0,
                "incorrect": 0,
                "accuracy": 0.0,
            }

        is_correct = bool(item.get("is_correct"))
        breakdown[key]["total"] += 1
        breakdown[key]["correct"] += 1 if is_correct else 0
        breakdown[key]["incorrect"] += 0 if is_correct else 1

    output = []
    for row in breakdown.values():
        row["accuracy"] = _safe_accuracy(row["correct"], row["total"])
        output.append(row)

    return sorted(output, key=lambda x: (x["topic"], x["subtopic"]))


def _detect_weak_areas(topic_breakdown):
    weak = []
    for row in topic_breakdown:
        # A subtopic is considered weak if there are at least 2 incorrect answers
        # or if accuracy dropped below 70%.
        if row["incorrect"] >= 2 or row["accuracy"] < 70:
            weak.append(
                {
                    "topic": row["topic"],
                    "subtopic": row["subtopic"],
                    "incorrect": row["incorrect"],
                    "total": row["total"],
                    "accuracy": row["accuracy"],
                    "reason": "Multiple mistakes or low accuracy",
                }
            )
    return weak


@learning_bp.route("/api/generate-content", methods=["POST"])
def generate_content():
    data = request.get_json(silent=True) or {}
    topic = str(data.get("topic") or "").strip()
    include_practice_questions = bool(data.get("include_practice_questions", True))
    num_practice_questions = int(data.get("num_practice_questions", 5))

    if not topic:
        return jsonify({"error": "topic is required"}), 400

    system_prompt = (
        "You are an expert AI tutor. Generate structured learning content for one topic from beginner to advanced. "
        "Return ONLY valid JSON with this exact schema: "
        "{topic, content:{beginner:{explanation,key_concepts,examples,use_cases,summary}, "
        "intermediate:{...}, advanced:{...}}, overall_summary, practice_questions}. "
        "practice_questions is optional array, but if present each item must include question, options(4), "
        "correct_answer, explanation, topic, subtopic."
    )
    user_message = (
        f"Topic: {topic}\n"
        f"Include practice questions: {include_practice_questions}\n"
        f"Number of practice questions: {num_practice_questions}"
    )

    try:
        raw = ask_llm(system_prompt, user_message)
        content = extract_json_payload_with_repair(
            raw,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint=(
                "JSON object with topic, content(beginner/intermediate/advanced), overall_summary, "
                "optional practice_questions[] with question, options[4], correct_answer, explanation, topic, subtopic"
            ),
        )

        if not isinstance(content, dict):
            raise ValueError("Generated learning content is not a JSON object")

        if not include_practice_questions:
            content.pop("practice_questions", None)

        return jsonify({"learning_content": content})
    except Exception as exc:
        fallback = _fallback_learning_content(topic, include_practice_questions, num_practice_questions)
        return jsonify(
            {
                "learning_content": fallback,
                "warning": f"LLM content generation failed; returned fallback content: {str(exc)}",
            }
        )


@learning_bp.route("/api/submit-test", methods=["POST"])
def submit_test():
    data = request.get_json(silent=True) or {}
    topic = str(data.get("topic") or "").strip() or "General"
    responses = data.get("responses", [])

    if not isinstance(responses, list) or not responses:
        return jsonify({"error": "responses must be a non-empty list"}), 400

    normalized_responses = []
    for item in responses:
        selected_answer = str(item.get("selected_answer") or "").strip()
        correct_answer = str(item.get("correct_answer") or "").strip()
        is_correct = selected_answer.lower() == correct_answer.lower() and correct_answer != ""

        normalized_responses.append(
            {
                "question": item.get("question", ""),
                "topic": str(item.get("topic") or topic).strip() or topic,
                "subtopic": str(item.get("subtopic") or "General").strip() or "General",
                "selected_answer": selected_answer,
                "correct_answer": correct_answer,
                "explanation": item.get("explanation", ""),
                "is_correct": is_correct,
            }
        )

    total = len(normalized_responses)
    correct = sum(1 for row in normalized_responses if row["is_correct"])
    incorrect = total - correct
    score_percent = _safe_accuracy(correct, total)

    topic_breakdown = _aggregate_topic_breakdown(normalized_responses)
    weak_areas = _detect_weak_areas(topic_breakdown)
    test_analysis = {
        "topic": topic,
        "total_questions": total,
        "correct_answers": correct,
        "incorrect_answers": incorrect,
        "score_percent": score_percent,
        "topic_breakdown": topic_breakdown,
        "weak_areas": weak_areas,
    }

    default_feedback = _build_detailed_feedback(test_analysis, topic)
    default_suggestions = _build_adaptive_suggestions(test_analysis, topic)

    ai_feedback = None
    ai_suggestions = None
    try:
        system_prompt = (
            "You are an academic performance coach. Return ONLY valid JSON with keys: "
            "feedback (string), suggestions (object with revise_topics, additional_study_content, practice_questions_plan arrays)."
        )
        user_message = f"Generate personalized response for this test analysis: {json.dumps(test_analysis)}"
        ai_output = ask_llm(system_prompt, user_message)
        repaired = extract_json_payload_with_repair(
            ai_output,
            system_prompt=system_prompt,
            user_message=user_message,
            schema_hint="JSON with feedback string and suggestions object containing three arrays",
        )
        if isinstance(repaired, dict):
            ai_feedback = repaired.get("feedback")
            ai_suggestions = repaired.get("suggestions")
    except Exception:
        # Silent fallback to deterministic feedback.
        pass

    final_feedback = ai_feedback if isinstance(ai_feedback, str) and ai_feedback.strip() else default_feedback
    final_suggestions = ai_suggestions if isinstance(ai_suggestions, dict) else default_suggestions

    progress = _load_progress()
    test_record = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "topic": topic,
        "score_percent": score_percent,
        "total_questions": total,
        "correct_answers": correct,
        "incorrect_answers": incorrect,
        "topic_breakdown": topic_breakdown,
        "weak_areas": weak_areas,
    }
    progress["tests"].append(test_record)
    _save_progress(progress)

    return jsonify(
        {
            "test_analysis": test_analysis,
            "feedback": final_feedback,
            "adaptive_suggestions": final_suggestions,
            "history": {
                "tests_taken": len(progress["tests"]),
                "latest_score_percent": score_percent,
            },
        }
    )


@learning_bp.route("/api/progress", methods=["GET"])
def get_progress():
    topic_filter = str(request.args.get("topic") or "").strip().lower()
    progress = _load_progress()

    tests = progress.get("tests", [])
    if topic_filter:
        tests = [row for row in tests if str(row.get("topic", "")).strip().lower() == topic_filter]

    total_tests = len(tests)
    average_score = round(sum(float(row.get("score_percent", 0.0)) for row in tests) / total_tests, 2) if total_tests else 0.0

    timeline = [
        {
            "timestamp": row.get("timestamp"),
            "topic": row.get("topic"),
            "score_percent": row.get("score_percent", 0.0),
        }
        for row in tests
    ]

    topic_trends = {}
    weak_counter = {}
    for row in tests:
        topic = row.get("topic", "General")
        topic_trends.setdefault(topic, []).append(float(row.get("score_percent", 0.0)))

        for weak in row.get("weak_areas", []):
            subtopic = weak.get("subtopic", "General")
            weak_counter[subtopic] = weak_counter.get(subtopic, 0) + 1

    topic_improvement = [
        {
            "topic": topic,
            "attempts": len(scores),
            "first_score": scores[0],
            "latest_score": scores[-1],
            "improvement": round(scores[-1] - scores[0], 2),
        }
        for topic, scores in topic_trends.items()
    ]

    frequent_weak_areas = [
        {"subtopic": subtopic, "occurrences": count}
        for subtopic, count in sorted(weak_counter.items(), key=lambda x: x[1], reverse=True)
    ]

    return jsonify(
        {
            "summary": {
                "tests_taken": total_tests,
                "average_score_percent": average_score,
                "topic_filter": topic_filter or None,
            },
            "timeline": timeline,
            "topic_improvement": topic_improvement,
            "frequent_weak_areas": frequent_weak_areas,
        }
    )
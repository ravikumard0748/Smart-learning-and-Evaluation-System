import re
from typing import List

from flask import Blueprint, jsonify, request

from llm_engine import ask_llm
from routes.json_utils import extract_json_payload_with_repair

document_rag_bp = Blueprint("document_rag", __name__)

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "he", "in", "is", "it", "its",
    "of", "on", "that", "the", "to", "was", "were", "will", "with", "this", "these", "those", "or", "if",
}


def _normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def _safe_int(value, default: int, minimum: int, maximum: int) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, parsed))


def _sentence_split(text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?])\s+", _normalize_text(text))
    return [part.strip() for part in parts if part.strip()]


def _top_sentences_for_terms(document_text: str, terms: set, limit: int = 4) -> List[str]:
    sentences = _sentence_split(document_text)
    if not sentences:
        return []

    if not terms:
        return sentences[:limit]

    scored = []
    for sentence in sentences:
        sentence_terms = _keywords(sentence)
        score = len(terms.intersection(sentence_terms))
        scored.append((score, sentence))

    ranked = sorted(scored, key=lambda row: row[0], reverse=True)
    selected = [item[1] for item in ranked if item[0] > 0][:limit]
    return selected if selected else sentences[:limit]


def _fallback_document_learning(topic: str, document_text: str, include_practice_questions: bool, num_questions: int) -> dict:
    chunks = _chunk_text(document_text, chunk_size=450, overlap=40)
    sentences = _sentence_split(document_text)

    beginner_snippets = [item for item in sentences[:3]] or [document_text[:250]]
    intermediate_snippets = [item for item in sentences[3:7]] or [chunks[0] if chunks else document_text[:300]]
    advanced_snippets = [item for item in sentences[7:11]] or [chunks[-1] if chunks else document_text[-300:]]

    content = {
        "topic": topic,
        "content": {
            "beginner": {
                "explanation": "This section introduces the document in simple terms.",
                "key_concepts": beginner_snippets,
                "examples": beginner_snippets[:2],
                "use_cases": [
                    "Understand the document's core ideas",
                    "Prepare for quick revision",
                ],
                "summary": "Start with the first key points and vocabulary from the document.",
            },
            "intermediate": {
                "explanation": "This section connects related ideas and details from the document.",
                "key_concepts": intermediate_snippets,
                "examples": intermediate_snippets[:2],
                "use_cases": [
                    "Build deeper conceptual understanding",
                    "Answer medium-difficulty questions",
                ],
                "summary": "Link sections and compare related points to improve understanding.",
            },
            "advanced": {
                "explanation": "This section highlights complex points, implications, and synthesis.",
                "key_concepts": advanced_snippets,
                "examples": advanced_snippets[:2],
                "use_cases": [
                    "Critical analysis and high-level discussion",
                    "Exam or interview preparation",
                ],
                "summary": "Focus on synthesis, implications, and edge cases from the document.",
            },
        },
        "overall_summary": "Generated using deterministic fallback from document text because AI generation was unavailable.",
    }

    if include_practice_questions:
        questions = []
        safe_count = _safe_int(num_questions, default=5, minimum=1, maximum=15)
        seeds = _top_sentences_for_terms(document_text, terms=set(), limit=safe_count)
        for index in range(safe_count):
            seed = seeds[index % len(seeds)] if seeds else "the document"
            questions.append(
                {
                    "question": f"Which statement best matches this document point: '{seed[:120]}'?",
                    "options": [
                        "It is directly stated in the document",
                        "It contradicts the document",
                        "It is unrelated to the document",
                        "The document does not discuss this",
                    ],
                    "correct_answer": "It is directly stated in the document",
                    "explanation": "The question is generated from text that appears in the provided document.",
                    "topic": topic,
                    "subtopic": "Document comprehension",
                }
            )
        content["practice_questions"] = questions

    return content


def _fallback_document_answer(question: str, document_text: str, retrieved_chunks: List[str]) -> str:
    terms = _keywords(question)
    best_sentences = _top_sentences_for_terms(" ".join(retrieved_chunks) or document_text, terms=terms, limit=3)
    if not best_sentences:
        return "I could not find enough matching content in the document to answer this question confidently."

    evidence = " ".join(best_sentences)
    return (
        "I could not use the AI model right now, so this is an extractive answer from the retrieved document context: "
        + evidence
    )


def _chunk_text(text: str, chunk_size: int = 900, overlap: int = 120) -> List[str]:
    normalized = _normalize_text(text)
    if not normalized:
        return []

    chunks = []
    step = max(1, chunk_size - overlap)
    for index in range(0, len(normalized), step):
        chunk = normalized[index:index + chunk_size].strip()
        if chunk:
            chunks.append(chunk)
    return chunks


def _keywords(text: str) -> set:
    tokens = re.findall(r"[A-Za-z0-9]+", text.lower())
    return {token for token in tokens if len(token) > 2 and token not in STOP_WORDS}


def _retrieve_relevant_chunks(document_text: str, question: str, top_k: int = 4) -> List[str]:
    chunks = _chunk_text(document_text)
    if not chunks:
        return []

    query_terms = _keywords(question)
    if not query_terms:
        return chunks[:top_k]

    scored = []
    for chunk in chunks:
        chunk_terms = _keywords(chunk)
        overlap_score = len(query_terms.intersection(chunk_terms))
        density = overlap_score / max(1, len(query_terms))
        score = overlap_score + density
        scored.append((score, chunk))

    ranked = sorted(scored, key=lambda row: row[0], reverse=True)
    selected = [item[1] for item in ranked[:top_k] if item[0] > 0]
    return selected if selected else chunks[:top_k]


@document_rag_bp.route("/api/document/learn", methods=["POST"])
def learn_from_document():
    data = request.get_json(silent=True) or {}
    document_text = _normalize_text(data.get("document_text", ""))
    topic = _normalize_text(data.get("topic", "")) or "Document"
    include_practice_questions = bool(data.get("include_practice_questions", True))
    num_practice_questions = _safe_int(data.get("num_practice_questions", 5), default=5, minimum=1, maximum=15)

    if len(document_text) < 50:
        return jsonify({"error": "document_text must contain at least 50 characters"}), 400

    limited_document = document_text[:12000]
    system_prompt = (
        "You are an expert tutor. Build learning material only from the given document. "
        "Do not add unrelated outside facts. Return ONLY valid JSON with this schema: "
        "{topic, content:{beginner:{explanation,key_concepts,examples,use_cases,summary}, "
        "intermediate:{explanation,key_concepts,examples,use_cases,summary}, "
        "advanced:{explanation,key_concepts,examples,use_cases,summary}}, overall_summary, practice_questions}. "
        "If practice_questions is present, each item has question, options(4), correct_answer, explanation, topic, subtopic."
    )
    user_message = (
        f"Topic preference: {topic}\n"
        f"Include practice questions: {include_practice_questions}\n"
        f"Number of practice questions: {num_practice_questions}\n"
        f"Document:\n{limited_document}"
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
            raise ValueError("Generated document learning content is not a JSON object")

        if not include_practice_questions:
            content.pop("practice_questions", None)

        return jsonify({"learning_content": content})
    except Exception as exc:
        fallback_content = _fallback_document_learning(
            topic,
            document_text,
            include_practice_questions=include_practice_questions,
            num_questions=num_practice_questions,
        )
        return jsonify(
            {
                "learning_content": fallback_content,
                "warning": f"AI generation unavailable; returned fallback content: {str(exc)}",
            }
        )


@document_rag_bp.route("/api/document/ask", methods=["POST"])
def ask_from_document():
    data = request.get_json(silent=True) or {}
    question = _normalize_text(data.get("question", ""))
    document_text = _normalize_text(data.get("document_text", ""))

    if not question:
        return jsonify({"error": "question is required"}), 400
    if len(document_text) < 50:
        return jsonify({"error": "document_text must contain at least 50 characters"}), 400

    retrieved_chunks = _retrieve_relevant_chunks(document_text, question, top_k=4)
    context_block = "\n\n".join([f"[Chunk {index + 1}] {chunk}" for index, chunk in enumerate(retrieved_chunks)])

    system_prompt = (
        "You are a helpful RAG tutor. Answer ONLY using the provided context chunks from the document. "
        "If the answer is not present in the context, clearly say that the document does not contain enough information. "
        "Keep answers clear and student-friendly, and cite chunk numbers like [Chunk 1]."
    )
    user_message = f"Question: {question}\n\nContext:\n{context_block}"

    try:
        answer = ask_llm(system_prompt, user_message)
        return jsonify(
            {
                "answer": answer,
                "retrieved_chunks": retrieved_chunks,
            }
        )
    except Exception as exc:
        fallback_answer = _fallback_document_answer(question, document_text, retrieved_chunks)
        return jsonify(
            {
                "answer": fallback_answer,
                "retrieved_chunks": retrieved_chunks,
                "warning": f"AI answering unavailable; returned extractive fallback answer: {str(exc)}",
            }
        )

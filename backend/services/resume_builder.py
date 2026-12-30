import json
import logging
import re
from typing import Any

from backend.services.resume_analysis import call_ollama_json, redact_personal_details


logger = logging.getLogger(__name__)


STOP_WORDS = {
    "and",
    "the",
    "for",
    "with",
    "from",
    "that",
    "this",
    "into",
    "your",
    "you",
    "are",
    "was",
    "were",
    "has",
    "have",
    "had",
    "its",
    "our",
    "their",
    "they",
    "them",
    "his",
    "her",
    "she",
    "him",
    "who",
    "which",
    "what",
    "when",
    "where",
    "how",
    "can",
    "will",
    "may",
    "not",
    "all",
    "any",
    "but",
    "also",
    "more",
    "most",
    "some",
    "such",
    "than",
    "then",
    "there",
    "here",
    "about",
    "across",
    "through",
    "using",
    "used",
    "work",
    "working",
    "experience",
}


GENERATION_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": [
        "careerObjective",
        "workExperience",
        "internships",
        "projects",
    ],
    "properties": {
        "careerObjective": {"type": "string"},
        "workExperience": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id", "bulletPoints"],
                "properties": {
                    "id": {"type": "string"},
                    "bulletPoints": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                },
                "additionalProperties": False,
            },
        },
        "internships": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id", "bulletPoints"],
                "properties": {
                    "id": {"type": "string"},
                    "bulletPoints": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                },
                "additionalProperties": False,
            },
        },
        "projects": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id", "bulletPoints"],
                "properties": {
                    "id": {"type": "string"},
                    "bulletPoints": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                },
                "additionalProperties": False,
            },
        },
    },
    "additionalProperties": False,
}

OBJECTIVE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": ["careerObjective"],
    "properties": {"careerObjective": {"type": "string"}},
    "additionalProperties": False,
}


def _meaningful_words(value: str) -> set[str]:
    return {
        word
        for word in re.findall(r"[a-z0-9]+", value.casefold())
        if len(word) > 2 and word not in STOP_WORDS
    }


def _has_source_overlap(generated: str, source: str) -> bool:
    return bool(_meaningful_words(generated) & _meaningful_words(source))


def _source_text(value: Any) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return " ".join(_source_text(item) for item in value)
    if isinstance(value, dict):
        return " ".join(
            _source_text(item)
            for key, item in value.items()
            if key != "id"
        )
    return ""


def _numbers(value: str) -> set[str]:
    return set(re.findall(r"\b\d+(?:[.,]\d+)?%?\b", value))


def _validate_generated_entries(
    generated: Any, source_entries: list[dict[str, Any]], section: str
) -> list[dict[str, Any]]:
    if not isinstance(generated, list):
        raise ValueError(f"Ollama returned an invalid {section} section.")

    expected_ids = {entry["id"] for entry in source_entries}
    sources_by_id = {entry["id"]: entry for entry in source_entries}
    generated_by_id: dict[str, list[str]] = {}
    for item in generated:
        if not isinstance(item, dict):
            raise ValueError(f"Ollama returned an invalid {section} entry.")
        entry_id = item.get("id")
        bullet_points = item.get("bulletPoints")
        if (
            not isinstance(entry_id, str)
            or entry_id not in expected_ids
            or entry_id in generated_by_id
            or not isinstance(bullet_points, list)
            or len(bullet_points) > 5
            or any(
                not isinstance(bullet, str)
                or not bullet.strip()
                or len(bullet) > 500
                for bullet in bullet_points
            )
        ):
            raise ValueError(f"Ollama returned unusable {section} content.")
        source_text = " ".join(
            str(value)
            for key, value in sources_by_id[entry_id].items()
            if key != "id"
        )
        clean_bullets = [bullet.strip() for bullet in bullet_points]
        supported_bullets = []
        for bullet in clean_bullets:
            if not _has_source_overlap(bullet, source_text):
                logger.warning(
                    "Discarding unsupported Ollama %s bullet for source entry %s",
                    section,
                    entry_id,
                )
                continue
            if not _numbers(bullet).issubset(_numbers(source_text)):
                logger.warning(
                    "Discarding Ollama %s bullet with unsupported numbers for source entry %s",
                    section,
                    entry_id,
                )
                continue
            supported_bullets.append(bullet)
        generated_by_id[entry_id] = supported_bullets

    if set(generated_by_id) != expected_ids:
        raise ValueError(f"Ollama omitted one or more {section} entries.")
    return [
        {"id": entry["id"], "bulletPoints": generated_by_id[entry["id"]]}
        for entry in source_entries
    ]


def generate_resume_content(data: dict[str, Any]) -> dict[str, Any]:
    personal_details = data.get("personalDetails", {})
    candidate_name = (
        personal_details.get("fullName")
        if isinstance(personal_details, dict)
        else None
    )
    source_content = {
        "careerObjective": data.get("careerObjective", ""),
        "education": data.get("education", []),
        "skills": data.get("skills", []),
        "projects": data.get("projects", []),
        "internships": data.get("internships", []),
        "certifications": data.get("certifications", []),
        "achievements": data.get("achievements", []),
        "languages": data.get("languages", []),
        "workExperience": data.get("workExperience", []),
    }
    if not any(
        [
            source_content["careerObjective"].strip(),
            *(
                entry.get("description", "").strip()
                for section in ("workExperience", "internships", "projects")
                for entry in source_content[section]
            ),
        ]
    ):
        raise ValueError(
            "Add a career objective or descriptions for experience, internships, or projects before generating."
        )

    safe_content = redact_personal_details(
        json.dumps(source_content, ensure_ascii=False), candidate_name
    )
    result = call_ollama_json(
        "Polish the supplied career objective and experience, internship, and project descriptions for a "
        "professional resume. Use only facts explicitly present in the supplied candidate content. Each "
        "bullet must use only facts from its own source entry; never transfer facts between entries or "
        "sections. Do not "
        "invent achievements, numbers, dates, responsibilities, outcomes, technologies, or qualifications. "
        "Do not fill missing details. Keep entry IDs unchanged and return one item per supplied entry in each "
        "section, including entries with an empty bulletPoints list when there is no description to rewrite. "
        "Create at most 5 concise bullet points per entry. Preserve the meaning and scope of each description. "
        "For an empty objective, return an empty string. Return only the supplied JSON schema.",
        safe_content,
        response_schema=GENERATION_SCHEMA,
    )

    raw_objective = result.get("careerObjective")
    if not isinstance(raw_objective, str) or len(raw_objective) > 2000:
        raise ValueError("Ollama returned an invalid career objective.")
    objective = raw_objective.strip()
    source_objective = source_content["careerObjective"].strip()
    if not source_objective:
        objective = ""
    else:
        complete_source = _source_text(source_content)
        if not _has_source_overlap(objective, complete_source):
            objective = ""
        if not _numbers(objective).issubset(_numbers(complete_source)):
            objective = ""
        if not objective:
            repaired = call_ollama_json(
                "Rewrite the supplied non-empty career objective as one concise, professional sentence. "
                "Preserve its stated career goal and role; do not omit it, add facts, or add numbers. "
                "Return only the supplied JSON schema.",
                json.dumps(
                    {"careerObjective": source_objective},
                    ensure_ascii=False,
                ),
                response_schema=OBJECTIVE_SCHEMA,
            ).get("careerObjective")
            if (
                not isinstance(repaired, str)
                or len(repaired) > 2000
                or not _has_source_overlap(repaired, complete_source)
                or not _numbers(repaired).issubset(_numbers(complete_source))
            ):
                raise ValueError("Ollama returned unsupported career objective content.")
            objective = repaired.strip()

    return {
        "careerObjective": objective,
        "workExperience": _validate_generated_entries(
            result.get("workExperience"),
            source_content["workExperience"],
            "work experience",
        ),
        "internships": _validate_generated_entries(
            result.get("internships"), source_content["internships"], "internship"
        ),
        "projects": _validate_generated_entries(
            result.get("projects"), source_content["projects"], "project"
        ),
    }

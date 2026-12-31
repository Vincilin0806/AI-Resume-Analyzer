import re
from typing import Any


ACTION_VERBS = {
    "achieved",
    "automated",
    "built",
    "created",
    "delivered",
    "designed",
    "developed",
    "implemented",
    "improved",
    "increased",
    "launched",
    "led",
    "managed",
    "optimized",
    "reduced",
}
METRIC_PATTERN = re.compile(
    r"(?<!\w)(?:\d+(?:\.\d+)?\s*%|\$\s?\d[\d,.]*|\d+\+?\s*(?:users|clients|"
    r"projects|hours|days|weeks|months|years|people|employees))(?!\w)",
    re.IGNORECASE,
)
DATE_RANGE_PATTERN = re.compile(
    r"\b(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:(?:19|20)\d{2}|present|current)\b",
    re.IGNORECASE,
)
SECTION_HEADINGS = {
    "skills": ("skills", "technical skills", "core competencies"),
    "education": ("education", "academic background"),
    "experience": ("experience", "work experience", "employment history", "work history"),
    "projects": ("projects", "personal projects", "selected projects"),
    "certifications": ("certifications", "certificates", "licenses"),
    "achievements": ("achievements", "awards", "accomplishments"),
}
WEIGHTS = {
    "Skills": 15,
    "Education": 15,
    "Work experience": 20,
    "Projects": 15,
    "Certifications": 8,
    "Achievements": 12,
    "Formatting": 10,
    "Resume language": 5,
}


def _section_presence(text: str) -> set[str]:
    headings = {
        re.sub(r"[^a-z ]", "", line.casefold()).strip()
        for line in text.splitlines()
    }
    return {
        section
        for section, aliases in SECTION_HEADINGS.items()
        if any(alias in headings for alias in aliases)
    }


def _percentage(has_section: bool, *signals: bool) -> int:
    if not has_section:
        return 0
    if not signals:
        return 100
    return round(40 + 60 * sum(signals) / len(signals))


def score_resume(text: str, details: dict[str, Any]) -> dict[str, Any]:
    normalized = text.casefold()
    sections = _section_presence(text)
    words = re.findall(r"\b[\w+#.-]+\b", text)
    unique_skills = {
        item.strip().casefold()
        for item in details.get("skills", [])
        if isinstance(item, str) and item.strip()
    }
    metrics = bool(METRIC_PATTERN.search(text))
    action_count = sum(
        bool(re.search(rf"\b{re.escape(verb)}\b", normalized))
        for verb in ACTION_VERBS
    )
    education_text = "\n".join(
        item for item in details.get("education", []) if isinstance(item, str)
    )
    experience_text = "\n".join(
        item for item in details.get("experience", []) if isinstance(item, str)
    )
    project_text = "\n".join(
        item for item in details.get("projects", []) if isinstance(item, str)
    )
    certification_text = "\n".join(
        item for item in details.get("certifications", []) if isinstance(item, str)
    )
    degree_evidence = bool(
        re.search(
            r"\b(bachelor|master|degree|diploma|ph\.?d|doctorate)\b",
            education_text,
            re.IGNORECASE,
        )
    )
    institution_or_date = bool(
        re.search(
            r"\b(university|college|institute|school|"
            r"(?:19|20)\d{2}(?:\s*[-–—]\s*(?:19|20)\d{2})?)\b",
            education_text,
            re.IGNORECASE,
        )
    )
    education_score = _percentage(
        "education" in sections, degree_evidence, institution_or_date
    )
    experience_score = _percentage(
        "experience" in sections,
        bool(DATE_RANGE_PATTERN.search(experience_text)),
        bool(METRIC_PATTERN.search(experience_text)),
        any(
            re.search(rf"\b{re.escape(verb)}\b", experience_text, re.IGNORECASE)
            for verb in ACTION_VERBS
        ),
    )
    projects_score = _percentage(
        "projects" in sections,
        bool(project_text.strip()),
        len(project_text.splitlines()) > 1 and bool(unique_skills),
    )
    certification_score = _percentage(
        "certifications" in sections,
        bool(
            re.search(
                r"\b(certified|credential|license|issued)\b",
                certification_text,
                re.IGNORECASE,
            )
        ),
    )
    achievement_score = round(
        50 * metrics + 50 * min(action_count, 2) / 2
    )
    heading_count = len(sections)
    line_lengths = [len(line) for line in text.splitlines() if line.strip()]
    overly_long_lines = sum(length > 220 for length in line_lengths)
    formatting_score = round(
        min(60, heading_count * 15)
        + 20 * (0 < len(words) and 250 <= len(words) <= 1200)
        + 20 * (bool(re.search(r"^\s*(?:[-*•]|\d+[.)])\s+", text, re.MULTILINE)))
        - min(20, overly_long_lines * 5)
    )
    language_score = round(
        50 * min(action_count, 4) / 4 + 50 * metrics
    )
    scores = {
        "Skills": min(100, 25 * len(unique_skills)),
        "Education": education_score,
        "Work experience": experience_score,
        "Projects": projects_score,
        "Certifications": certification_score,
        "Achievements": achievement_score,
        "Formatting": max(0, formatting_score),
        "Resume language": language_score,
    }
    weighted_score = round(
        sum(WEIGHTS[name] * score for name, score in scores.items())
        / sum(WEIGHTS.values())
    )

    feedback = [
        f"Add or strengthen the {name.lower()} section with evidence from your experience."
        for name, score in scores.items()
        if score < 60
    ]
    if not feedback:
        feedback.append("Your resume includes evidence across the main content areas.")

    return {
        "resume_score": weighted_score,
        "score_breakdown": [
            {"category": name, "score": score, "weight": WEIGHTS[name]}
            for name, score in scores.items()
        ],
        "feedback": feedback,
        "scoring_note": (
            "This content score is based on resume evidence and structure. "
            "Formatting uses extracted headings, bullets, and line lengths, so visual layout may not be represented. "
            "Job fit is scored separately against a supplied job description."
        ),
    }

"""Narrative feedback for the Defrix report, written by Groq.

Scoring is deterministic and done in the app. This module only turns the
results into readable coaching. If there is no key or the call fails, the
caller returns an error and the app falls back to its offline review.
"""
import json
import os

from dotenv import load_dotenv

load_dotenv()

MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

SYSTEM = (
    "You are a senior SOC analyst coaching a student after a simulated shift. "
    "You are given the exact results. Do not change the score or the verdicts. "
    "Be specific, encouraging and honest. Refer to alerts by name. "
    "Reply with JSON only, with keys: summary (string, 2-3 sentences), "
    "strengths (list of up to 4 strings), gaps (list of up to 4 strings), "
    "notes_review (string or null: comment on the quality of the analyst's case notes), "
    "next_steps (list of up to 3 strings)."
)


def generate_feedback(payload: dict):
    key = os.getenv("GROQ_API_KEY")
    if not key:
        return None
    from groq import Groq

    client = Groq(api_key=key)
    resp = client.chat.completions.create(
        model=MODEL,
        temperature=0.4,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": json.dumps(payload)},
        ],
    )
    data = json.loads(resp.choices[0].message.content)
    for k in ("strengths", "gaps", "next_steps"):
        if not isinstance(data.get(k), list):
            data[k] = []
    data.setdefault("summary", "")
    data.setdefault("notes_review", None)
    return data

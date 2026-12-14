from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from feedback import MODEL, generate_feedback

app = FastAPI(title="Defrix backend")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class FeedbackRequest(BaseModel):
    scenario: str
    difficulty: str
    score: int
    metrics: dict
    handover: str = ""
    alerts: list[dict]


@app.get("/health")
def health():
    return {"ok": True, "model": MODEL}


@app.post("/api/feedback")
def feedback(req: FeedbackRequest):
    try:
        data = generate_feedback(req.model_dump())
    except Exception as exc:  # network, rate limit, bad JSON
        raise HTTPException(status_code=502, detail=f"Feedback failed: {exc}")
    if data is None:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY is not set")
    return {"feedback": data}

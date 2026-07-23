import json

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from agent import root_agent

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

session_service = InMemorySessionService()
runner = Runner(agent=root_agent, app_name="hr_copilot", session_service=session_service)

_known_sessions: set[str] = set()


async def _stream(session_id: str, message: str):
    if session_id not in _known_sessions:
        await session_service.create_session(
            app_name="hr_copilot",
            user_id="user",
            session_id=session_id,
        )
        _known_sessions.add(session_id)

    content = types.Content(
        role="user",
        parts=[types.Part.from_text(text=message)],
    )

    async for event in runner.run_async(
        user_id="user",
        session_id=session_id,
        new_message=content,
    ):
        if event.content and event.content.parts:
            for part in event.content.parts:
                if part.text:
                    yield f"data: {json.dumps({'text': part.text})}\n\n"

    yield "data: [DONE]\n\n"


@app.post("/chat")
async def chat(request: Request):
    body = await request.json()
    message = body["message"]
    session_id = body.get("session_id", "default")
    return StreamingResponse(
        _stream(session_id, message),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no"},
    )

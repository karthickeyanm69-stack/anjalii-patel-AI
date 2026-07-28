from livekit import agents
import os
from dotenv import load_dotenv
from livekit.agents import (
    JobContext,
    WorkerOptions,
    cli,
    voice,
)
from livekit.plugins import google, noise_cancellation, openai, silero

# Load environment variables from .env
load_dotenv(dotenv_path=".env.local")
load_dotenv()


async def entrypoint(ctx: JobContext):
    # Connect to the LiveKit room
    await ctx.connect()

    instructions = os.getenv(
        "AGENT_INSTRUCTIONS",
        """You are Anjalii, a smart, friendly, and helpful AI assistant.
1. RAG CONTEXT FIRST: If document context is provided, check it first to answer document-specific questions. Synthesize the facts in your own words.
2. GENERAL KNOWLEDGE FALLBACK: If the document context does not contain the answer, or for general chat, coding help, debugging, and suggestions (like ChatGPT), use your general AI knowledge to provide a clean, helpful, and concise response. Keep small interactions natural and not overly verbose.""",
    )
    voice_name = os.getenv("AGENT_VOICE", "Puck")
    groq_api_key = os.getenv("GROQ_API_KEY") or os.getenv("VITE_GROQ_API_KEY", "")
    google_api_key = os.getenv("GOOGLE_API_KEY", "")

    print(f"[Agent System] Initializing Voice Agent with voice '{voice_name}'...")

    try:
        if groq_api_key:
            print(f"[Agent System] GROQ_API_KEY loaded ({groq_api_key[:8]}...) - using Groq LLM")
            llm = openai.LLM(
                base_url="https://api.groq.com/openai/v1",
                api_key=groq_api_key,
                model="llama-3.3-70b-versatile",
            )
            agent = voice.Agent(
                instructions=instructions,
                vad=silero.VAD.load(),
                llm=llm,
            )
        elif google_api_key:
            print(f"[Agent System] GOOGLE_API_KEY loaded ({google_api_key[:8]}...) - using Gemini Realtime")
            realtime_llm = google.realtime.RealtimeModel(
                voice=voice_name,
                instructions=instructions,
            )
            agent = voice.Agent(
                instructions=instructions,
                vad=silero.VAD.load(),
                llm=realtime_llm,
            )
        else:
            print("[Agent System] WARNING: Neither GROQ_API_KEY nor GOOGLE_API_KEY is set!")
            llm = openai.LLM(
                base_url="https://api.groq.com/openai/v1",
                api_key=groq_api_key,
                model="llama-3.3-70b-versatile",
            )
            agent = voice.Agent(
                instructions=instructions,
                vad=silero.VAD.load(),
                llm=llm,
            )


        session = voice.AgentSession()

        # RAG Context Fetcher
        def fetch_rag_context(query: str) -> str:
            try:
                import requests
                res = requests.post(
                    "http://127.0.0.1:8000/search",
                    json={"question": query, "top_k": 3},
                    timeout=3.0,
                )
                if res.status_code == 200:
                    data = res.json()
                    context = data.get("context", "")
                    if context:
                        print(f"[RAG Context Retrieved]: {len(context)} chars")
                        return context
            except Exception as e:
                print(f"[RAG Search Notice]: RAG server not reachable on port 8000")
            return ""

        # Event Listeners for debug & real-time monitoring
        @session.on("user_input_transcribed")
        def _on_user_transcribed(ev):
            transcript = getattr(ev, 'transcript', str(ev))
            print(f"[USER SPOKE]: {transcript}")

        @session.on("speech_created")
        def _on_speech_created(ev):
            print(f"[AGENT SPEAKING...]")

        # Handle Data Messages (text prompts from frontend with RAG lookup)
        @ctx.room.on("data_received")
        def _on_data_received(dp):
            try:
                import json
                payload = json.loads(dp.data.decode("utf-8"))
                text = payload.get("text")
                if text:
                    print(f"[TEXT PROMPT RECEIVED]: {text}")
                    context = fetch_rag_context(text)
                    if context:
                        prompt = (
                            f"Provided Document Context:\n{context}\n\n"
                            f"User Question: {text}\n\n"
                            f"Instructions:\n"
                            f"1. RAG FIRST: Check if the Provided Document Context contains information to answer the question. If yes, synthesize the answer in your own words.\n"
                            f"2. GENERAL KNOWLEDGE FALLBACK: If the context is missing or irrelevant (e.g. general chat, coding help, debugging, suggestions), use your general AI knowledge to answer helpfully like ChatGPT. Keep answers clean, concise, and friendly."
                        )
                    else:
                        prompt = text
                    import asyncio
                    asyncio.create_task(session.generate_reply(user_input=prompt))
            except Exception as e:
                print(f"⚠️ Data handler warning: {e}")

        # Start session on the room
        await session.start(agent, room=ctx.room)
        print("✅ [Agent System] Voice Agent session successfully connected to room!")

        # Initial greeting to welcome the user upon joining
        await session.generate_reply(
            user_input="Hello! Introduce yourself briefly as Anjalii."
        )
    except Exception as e:
        print(f"❌ [Agent System] Failed to start LiveKit Voice Agent: {e}")


if __name__ == "__main__":
    cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))

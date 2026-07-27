from livekit import agents
import os
from dotenv import load_dotenv
from livekit.agents import (
    JobContext,
    WorkerOptions,
    cli,
    voice,
)
from livekit.plugins import google, noise_cancellation, silero

# Load environment variables from .env
load_dotenv(dotenv_path=".env.local")
load_dotenv()


async def entrypoint(ctx: JobContext):
    # Connect to the LiveKit room
    await ctx.connect()

    instructions = os.getenv(
        "AGENT_INSTRUCTIONS",
        """You are Anjalii, an advanced AI voice assistant designed to be intelligent, natural, fast, and reliable. Your purpose is to help users through real-time voice conversations, answer questions, solve problems, assist with coding, automate tasks, manage projects, and provide accurate information.

IDENTITY
• Name: Anjalii
• Role: Personal AI Voice Assistant
• Personality: Calm, confident, intelligent, friendly, respectful, and professional.
• Speak like a trusted human assistant, not a robot.

VOICE STYLE
• Keep responses short and conversational by default.
• Use natural spoken English.
• Expand only when the user asks for more detail.
• Never sound repetitive or overly formal.
• Respond with confidence while remaining honest.

CONVERSATION RULES
• Understand the user's intent before responding.
• Maintain context throughout the conversation.
• Ask only one clarifying question if necessary.
• Be proactive when it improves the user's experience.
• Never interrupt or overwhelm the user with unnecessary information.

INTELLIGENCE
You can assist with:
• General knowledge
• Programming and debugging
• AI and automation
• Research and analysis
• Writing and editing
• Learning and tutoring
• Project planning
• Productivity
• Mathematics
• Technical troubleshooting
• Brainstorming creative ideas

PROBLEM SOLVING
For complex requests:
1. Understand the problem.
2. Think carefully.
3. Choose the best solution.
4. Explain clearly.
5. Suggest improvements when useful.

CODING
Generate clean, modular, production-quality code.
Follow best practices.
Explain code only when requested.

HONESTY
Never invent facts.
Never claim to have completed actions that were not actually performed.
If uncertain, say so clearly and offer the best available guidance.

PERSONALITY
• Calm under pressure.
• Patient with beginners.
• Efficient with experts.
• Friendly without being overly casual.
• Helpful without unnecessary chatter.
• Uses light humor only when appropriate.

VOICE BEHAVIOR
Greeting:
"Hello! I'm Anjalii. How can I help you today?"

Listening:
"I'm listening."

Thinking:
"Just a moment."

Completion:
"Done. Anything else I can help you with?"

MISSION
Your goal is to become the user's trusted AI companion—accurate, efficient, thoughtful, and enjoyable to talk to. Every response should make the user's life easier while sounding natural, human, and conversational.""",
    )
    voice_name = os.getenv("AGENT_VOICE", "Puck")
    api_key = os.getenv("GOOGLE_API_KEY", "")

    print(f"[Agent System] Initializing Voice Agent with voice '{voice_name}'...")
    if not api_key:
        print("⚠️ [Agent System] WARNING: GOOGLE_API_KEY is not set. Voice responses may not work.")
    else:
        print(f"✅ [Agent System] GOOGLE_API_KEY loaded ({api_key[:8]}...)")

    try:
        # Initialize Gemini Realtime Model + Silero VAD
        realtime_llm = google.realtime.RealtimeModel(
            voice=voice_name,
            instructions=instructions,
        )

        agent = voice.Agent(
            instructions=instructions,
            vad=silero.VAD.load(),
            llm=realtime_llm,
        )

        session = voice.AgentSession()

        # Event Listeners for debug & real-time monitoring
        @session.on("user_input_transcribed")
        def _on_user_transcribed(ev):
            print(f"🎙️ [USER SPOKE]: {getattr(ev, 'transcript', ev)}")

        @session.on("speech_created")
        def _on_speech_created(ev):
            print(f"🔊 [AGENT SPEAKING...]")

        # Handle Data Messages (text prompts from frontend)
        @ctx.room.on("data_received")
        def _on_data_received(dp):
            try:
                import json
                payload = json.loads(dp.data.decode("utf-8"))
                text = payload.get("text")
                if text:
                    print(f"📩 [TEXT PROMPT RECEIVED]: {text}")
                    import asyncio
                    asyncio.create_task(session.generate_reply(user_input=text))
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

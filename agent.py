from livekit import agents
import os
from dotenv import load_dotenv
from livekit.agents import (
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
    voice,
)
from livekit.plugins import google, noise_cancellation

# Load environment variables
load_dotenv(dotenv_path=".env.local")
load_dotenv()


async def entrypoint(ctx: JobContext):
    # Connect to the room
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    # Initialize the voice agent using Gemini Realtime (uses GOOGLE_API_KEY)
    agent = voice.Agent(
        instructions="Greet the user and offer your assistance. You should start by speaking in English.",
        llm=google.realtime.RealtimeModel(
            voice="Puck",
        ),
    )

    # Initialize the session and start with the agent
    session = voice.AgentSession()
    await session.start(agent, room=ctx.room)

    # Greet the user
    await session.generate_reply(
        user_input="Hello! Please introduce yourself."
    )


if __name__ == "__main__":
    cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))

import type { VoiceState } from '../components/StatusBadge';

export interface LiveKitCallbacks {
  onStateChange?: (state: VoiceState) => void;
  onTranscript?: (who: 'You' | 'Aria', text: string) => void;
  onAudioVolume?: (volume: number) => void;
  onError?: (error: string) => void;
}

// Global active connection ref
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let activeRoom: any = null;
let audioCtx: AudioContext | null = null;
let animFrame: number | null = null;

/**
 * Connect to a LiveKit Room using Server URL and Access Token
 */
export async function connectLiveKit(
  url: string,
  token: string,
  callbacks: LiveKitCallbacks
): Promise<boolean> {
  if (!url || !token) {
    callbacks.onError?.('Please provide both LiveKit Server URL and Token in ⚙ Settings.');
    return false;
  }

  try {
    // Dynamic import to support graceful loading
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const LiveKit = await (import('livekit-client') as any).catch(() => null);

    if (!LiveKit || !LiveKit.Room) {
      callbacks.onError?.('livekit-client package is not installed. Please run "npm install livekit-client".');
      return false;
    }

    // Clean existing room if connected
    await disconnectLiveKit();

    callbacks.onStateChange?.('thinking');

    const room = new LiveKit.Room({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        autoGainControl: true,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    activeRoom = room;

    // Room Event Listeners
    room.on(LiveKit.RoomEvent.Connected, async () => {
      callbacks.onStateChange?.('listening');
      callbacks.onTranscript?.('Aria', 'Connected to LiveKit Voice Agent.');

      // Enable local microphone
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (err) {
        console.warn('[LiveKit] Mic enable warning:', err);
      }
    });

    room.on(LiveKit.RoomEvent.Disconnected, () => {
      callbacks.onStateChange?.('idle');
      cleanupAudio();
    });

    room.on(LiveKit.RoomEvent.TrackSubscribed, (track: any, _publication: any, _participant: any) => {
      if (track.kind === LiveKit.Track.Kind.Audio) {
        // Attach audio element to hear agent voice
        const audioElement = track.attach();
        audioElement.setAttribute('autoplay', 'true');

        callbacks.onStateChange?.('speaking');

        // Setup audio volume meter for agent track
        try {
          setupAudioAnalyser(audioElement, (vol) => {
            callbacks.onAudioVolume?.(vol);
            if (vol > 8) {
              callbacks.onStateChange?.('speaking');
            }
          });
        } catch {
          // Analyzer fallback
        }
      }
    });

    room.on(LiveKit.RoomEvent.TrackUnsubscribed, (track: any) => {
      if (track.kind === LiveKit.Track.Kind.Audio) {
        track.detach();
        callbacks.onStateChange?.('listening');
      }
    });

    // Handle transcription / data messages
    room.on(LiveKit.RoomEvent.DataReceived, (payload: Uint8Array, participant: any) => {
      try {
        const str = new TextDecoder().decode(payload);
        const data = JSON.parse(str);
        if (data.type === 'transcript' || data.text) {
          const who = participant?.isAgent ? 'Aria' : 'You';
          callbacks.onTranscript?.(who, data.text || str);
        }
      } catch {
        // Plain text message
        const text = new TextDecoder().decode(payload);
        callbacks.onTranscript?.('Aria', text);
      }
    });

    // Connect to LiveKit Room
    await room.connect(url.trim(), token.trim());
    return true;
  } catch (err: any) {
    console.error('[LiveKit] Connection Error:', err);
    callbacks.onError?.(err?.message || 'Failed to connect to LiveKit server.');
    callbacks.onStateChange?.('idle');
    return false;
  }
}

/**
 * Disconnect from the current LiveKit Room
 */
export async function disconnectLiveKit(): Promise<void> {
  if (activeRoom) {
    try {
      await activeRoom.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    activeRoom = null;
  }
  cleanupAudio();
}

/**
 * Send text input over LiveKit Data Channel
 */
export async function sendLiveKitTextMessage(text: string): Promise<boolean> {
  if (!activeRoom) return false;
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify({ type: 'user_text', text }));
    await activeRoom.localParticipant.publishData(data, { reliable: true });
    return true;
  } catch (e) {
    console.error('[LiveKit] Publish data error:', e);
    return false;
  }
}

/**
 * Check if LiveKit is currently connected
 */
export function isLiveKitConnected(): boolean {
  return activeRoom && activeRoom.state === 'connected';
}

function setupAudioAnalyser(mediaElem: HTMLMediaElement, onVolume: (vol: number) => void) {
  cleanupAudio();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  audioCtx = new AudioCtx();
  const source = audioCtx.createMediaElementSource(mediaElem);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  analyser.connect(audioCtx.destination);

  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  const check = () => {
    analyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const avg = sum / dataArray.length;
    const vol = Math.min(100, Math.round((avg / 128) * 100));
    onVolume(vol);
    animFrame = requestAnimationFrame(check);
  };
  check();
}

function cleanupAudio() {
  if (animFrame) {
    cancelAnimationFrame(animFrame);
    animFrame = null;
  }
  if (audioCtx) {
    audioCtx.close().catch(() => {});
    audioCtx = null;
  }
}

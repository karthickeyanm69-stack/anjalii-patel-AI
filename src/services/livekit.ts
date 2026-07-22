import { Room, RoomEvent, Track } from 'livekit-client';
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

function base64UrlEncode(buffer: ArrayBuffer | Uint8Array | string): string {
  let bytes: Uint8Array;
  if (typeof buffer === 'string') {
    bytes = new TextEncoder().encode(buffer);
  } else if (buffer instanceof ArrayBuffer) {
    bytes = new Uint8Array(buffer);
  } else {
    bytes = buffer;
  }
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Generate a LiveKit JWT Access Token automatically using Web Crypto API
 */
export async function generateLiveKitToken(
  roomName: string = 'console-room',
  participantName: string = 'User'
): Promise<string> {
  const apiKey =
    localStorage.getItem('livekit_api_key') ||
    import.meta.env.VITE_LIVEKIT_API_KEY ||
    'APIozAD2moSEPzU';
  const apiSecret =
    localStorage.getItem('livekit_api_secret') ||
    import.meta.env.VITE_LIVEKIT_API_SECRET ||
    'CKUMefXxNECkqDIq3KSBqYYg6DTP19jGAilit8J5Dx5';

  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    exp: now + 24 * 3600,
    iss: apiKey,
    sub: `${participantName}_${Math.random().toString(36).substring(2, 7)}`,
    nbf: now,
    video: {
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
    },
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  const secretKeyData = new TextEncoder().encode(apiSecret);
  const key = await crypto.subtle.importKey(
    'raw',
    secretKeyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(dataToSign)
  );

  const encodedSignature = base64UrlEncode(signature);
  return `${dataToSign}.${encodedSignature}`;
}

/**
 * Connect to a LiveKit Room using Server URL and Access Token (with auto token generation)
 */
export async function connectLiveKit(
  url?: string,
  token?: string,
  callbacks: LiveKitCallbacks = {}
): Promise<boolean> {
  const targetUrl =
    url?.trim() ||
    localStorage.getItem('livekit_url') ||
    import.meta.env.VITE_LIVEKIT_URL ||
    'wss://anjalii-ai-u4w21vc9.livekit.cloud';

  let targetToken = token?.trim() || localStorage.getItem('livekit_token') || '';

  if (!targetToken) {
    try {
      targetToken = await generateLiveKitToken();
    } catch (err: any) {
      console.error('[LiveKit] Auto-token generation failed:', err);
      callbacks.onError?.('Could not generate LiveKit access token.');
      return false;
    }
  }

  try {
    // Clean existing room if connected
    await disconnectLiveKit();

    callbacks.onStateChange?.('thinking');

    const room = new Room({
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
    room.on(RoomEvent.Connected, async () => {
      callbacks.onStateChange?.('listening');
      callbacks.onTranscript?.('Aria', 'Connected to LiveKit Voice Agent.');

      // Enable local microphone
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (err) {
        console.warn('[LiveKit] Mic enable warning:', err);
      }
    });

    room.on(RoomEvent.Disconnected, () => {
      callbacks.onStateChange?.('idle');
      cleanupAudio();
    });

    room.on(RoomEvent.TrackSubscribed, (track: any, _publication: any, _participant: any) => {
      if (track.kind === Track.Kind.Audio) {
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

    room.on(RoomEvent.TrackUnsubscribed, (track: any) => {
      if (track.kind === Track.Kind.Audio) {
        track.detach();
        callbacks.onStateChange?.('listening');
      }
    });

    // Handle transcription / data messages
    room.on(RoomEvent.DataReceived, (payload: Uint8Array, participant: any) => {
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
    await room.connect(targetUrl, targetToken);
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
  return activeRoom !== null && activeRoom.state === 'connected';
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

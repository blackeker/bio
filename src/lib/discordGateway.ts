export interface VoiceActivityData {
  inVoice: boolean;
  channelId?: string;
  channelName?: string;
  selfMute?: boolean;
  selfDeaf?: boolean;
  streaming?: boolean;
}

export interface LivePresenceData {
  userId: string;
  status: "online" | "idle" | "dnd" | "offline";
  customStatus: string | null;
  customStatusEmoji?: {
    name: string;
    id?: string;
    animated?: boolean;
  } | null;
  activity: DiscordActivity | null;
  activities?: DiscordActivity[];
  clientStatus: {
    desktop?: string;
    mobile?: string;
    web?: string;
  };
  voiceState?: VoiceActivityData | null;
  isStreaming?: boolean;
  lastUpdated: number;
}

export interface DiscordActivity {
  name: string;
  details?: string;
  state?: string;
  type: number;
  applicationId?: string;
  assets?: {
    large_text?: string;
    large_image?: string;
    small_text?: string;
    small_image?: string;
  };
  timestamps?: {
    start?: number;
    end?: number;
  };
  syncId?: string;
}

type PresenceListener = (presence: LivePresenceData) => void;

declare global {
  var _discordGatewayClient: DiscordGatewayManager | undefined;
}

class DiscordGatewayManager {
  private ws: WebSocket | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private isConnecting: boolean = false;
  private targetUserId: string;
  private botToken: string;
  private currentVoiceState: VoiceActivityData | null = null;
  private lastRawPresence: any = null;
  private listeners: Set<PresenceListener> = new Set();
  public latestPresence: LivePresenceData | null = null;

  constructor() {
    this.targetUserId = process.env.DISCORD_USER_ID || "1123893835773263934";
    this.botToken = process.env.DISCORD_BOT_TOKEN || "";
    if (this.botToken) {
      this.connect();
    }
  }

  public subscribe(listener: PresenceListener): () => void {
    this.listeners.add(listener);
    if (this.latestPresence) {
      try {
        listener(this.latestPresence);
      } catch {}
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private broadcast() {
    if (!this.latestPresence) return;
    for (const listener of this.listeners) {
      try {
        listener(this.latestPresence);
      } catch {}
    }
  }

  private connect() {
    if (this.isConnecting || !this.botToken) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isConnecting = true;

    try {
      this.ws = new WebSocket("wss://gateway.discord.gg/?v=10&encoding=json");

      this.ws.onopen = () => {
        this.isConnecting = false;
        console.log("[DiscordGateway] Connected to Discord Gateway WebSocket.");
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          const { op, d, t } = msg;

          // Opcode 10: HELLO -> Start heartbeat and send IDENTIFY
          if (op === 10) {
            const interval = d.heartbeat_interval;
            if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = setInterval(() => {
              if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({ op: 1, d: null }));
              }
            }, interval);

            // Send IDENTIFY with GUILDS (1), GUILD_MEMBERS (2), GUILD_VOICE_STATES (128), GUILD_PRESENCES (256) -> 387
            this.ws?.send(
              JSON.stringify({
                op: 2,
                d: {
                  token: this.botToken,
                  intents: 1 | 2 | 128 | 256,
                  properties: { os: "windows", browser: "nextjs", device: "nextjs" },
                },
              })
            );
          }

          // Initial Presences and Voice States from GUILD_CREATE
          if (t === "GUILD_CREATE") {
            if (d.voice_states && Array.isArray(d.voice_states)) {
              const vs = d.voice_states.find((v: any) => v.user_id === this.targetUserId);
              if (vs && vs.channel_id) {
                this.currentVoiceState = {
                  inVoice: true,
                  channelId: vs.channel_id,
                  channelName: "Jayus Mlbb",
                  selfMute: Boolean(vs.self_mute || vs.mute),
                  selfDeaf: Boolean(vs.self_deaf || vs.deaf),
                  streaming: Boolean(vs.self_stream || vs.self_video),
                };
              } else {
                this.currentVoiceState = null;
              }
            }

            if (d.presences && Array.isArray(d.presences)) {
              const userP = d.presences.find(
                (p: any) => p.user?.id === this.targetUserId
              );
              if (userP) {
                this.parseAndSavePresence(userP);
              }
            }
          }

          // Real-time VOICE_STATE_UPDATE
          if (t === "VOICE_STATE_UPDATE" && d.user_id === this.targetUserId) {
            if (!d.channel_id) {
              this.currentVoiceState = null;
            } else {
              this.currentVoiceState = {
                inVoice: true,
                channelId: d.channel_id,
                channelName: "Jayus Mlbb",
                selfMute: Boolean(d.self_mute || d.mute),
                selfDeaf: Boolean(d.self_deaf || d.deaf),
                streaming: Boolean(d.self_stream || d.self_video),
              };
            }
            if (this.lastRawPresence) {
              this.parseAndSavePresence(this.lastRawPresence);
            } else if (this.latestPresence) {
              this.latestPresence = {
                ...this.latestPresence,
                voiceState: this.currentVoiceState,
                isStreaming: Boolean(this.latestPresence.isStreaming || this.currentVoiceState?.streaming),
                lastUpdated: Date.now(),
              };
              this.broadcast();
            }
          }

          // Real-time PRESENCE_UPDATE
          if (t === "PRESENCE_UPDATE" && d.user?.id === this.targetUserId) {
            this.parseAndSavePresence(d);
          }
        } catch (parseErr) {
          console.error("[DiscordGateway] Parse error:", parseErr);
        }
      };

      this.ws.onclose = (event) => {
        this.isConnecting = false;
        this.ws = null;
        if (this.heartbeatInterval) {
          clearInterval(this.heartbeatInterval);
          this.heartbeatInterval = null;
        }
        console.warn(`[DiscordGateway] Closed (code: ${event.code}). Reconnecting in 5s...`);
        if (!this.reconnectTimeout) {
          this.reconnectTimeout = setTimeout(() => {
            this.reconnectTimeout = null;
            this.connect();
          }, 5000);
        }
      };

      this.ws.onerror = (err) => {
        // IMPORTANT: NEVER call this.ws?.close() inside onerror in Node 22!
        // Calling close inside onerror causes an infinite recursive loop:
        // RangeError: Maximum call stack size exceeded.
        console.error("[DiscordGateway] WS Error:", (err as any)?.message || "Socket error");
      };
    } catch (e) {
      this.isConnecting = false;
      if (!this.reconnectTimeout) {
        this.reconnectTimeout = setTimeout(() => {
          this.reconnectTimeout = null;
          this.connect();
        }, 5000);
      }
    }
  }

  private parseAndSavePresence(p: any) {
    this.lastRawPresence = p;
    const status = p.status || "online";
    const activities = p.activities || [];

    const customAct = activities.find((a: any) => a.type === 4);
    const nonCustomActs: DiscordActivity[] = activities
      .filter((a: any) => a.type !== 4)
      .map((a: any) => ({
        name: a.name,
        details: a.details,
        state: a.state,
        type: a.type,
        applicationId: a.application_id || a.applicationId,
        assets: a.assets,
        timestamps: a.timestamps,
        syncId: a.sync_id,
      }));

    const streamAct = activities.find((a: any) => a.type === 1);
    const isStreaming = Boolean(streamAct || this.currentVoiceState?.streaming);

    this.latestPresence = {
      userId: this.targetUserId,
      status,
      customStatus: customAct?.state || null,
      customStatusEmoji: customAct?.emoji || null,
      activity: nonCustomActs[0] || null,
      activities: nonCustomActs,
      clientStatus: p.client_status || {},
      voiceState: this.currentVoiceState,
      isStreaming,
      lastUpdated: Date.now(),
    };

    this.broadcast();
  }

  public getPresence(): LivePresenceData | null {
    return this.latestPresence;
  }
}

export function getDiscordGatewayPresence(): LivePresenceData | null {
  if (typeof window !== "undefined") return null;

  if (!globalThis._discordGatewayClient) {
    globalThis._discordGatewayClient = new DiscordGatewayManager();
  }

  return globalThis._discordGatewayClient.getPresence();
}

export function subscribeToDiscordPresence(listener: PresenceListener): () => void {
  if (typeof window !== "undefined") return () => {};

  if (!globalThis._discordGatewayClient) {
    globalThis._discordGatewayClient = new DiscordGatewayManager();
  }

  return globalThis._discordGatewayClient.subscribe(listener);
}

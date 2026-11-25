const client_id = process.env.SPOTIFY_CLIENT_ID;
const client_secret = process.env.SPOTIFY_CLIENT_SECRET;
const refresh_token = process.env.SPOTIFY_REFRESH_TOKEN;

const basic = Buffer.from(`${client_id}:${client_secret}`).toString("base64");
const NOW_PLAYING_ENDPOINT = `https://api.spotify.com/v1/me/player/currently-playing`;
const TOKEN_ENDPOINT = `https://accounts.spotify.com/api/token`;

let cachedToken: { token: string; expiresAt: number } | null = null;

const getAccessToken = async () => {
  if (!client_id || !client_secret || !refresh_token) {
    return { access_token: null, error: "Missing credentials" };
  }

  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now + 60000) {
    return { access_token: cachedToken.token };
  }

  try {
    const response = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refresh_token,
      }),
      cache: "no-store",
    });

    const data = await response.json();
    if (data.access_token) {
      cachedToken = {
        token: data.access_token,
        expiresAt: now + (data.expires_in || 3600) * 1000,
      };
      return { access_token: data.access_token };
    }
    return { access_token: null, error: data.error_description || "Token request failed" };
  } catch (error) {
    console.error("Error refreshing Spotify access token:", error);
    return { access_token: null, error };
  }
};

export const getNowPlaying = async () => {
  const { access_token } = await getAccessToken();

  if (!access_token) {
    return new Response(JSON.stringify({ isPlaying: false, message: "No token" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  return fetch(NOW_PLAYING_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
    cache: "no-store",
  });
};

export const getAudioFeatures = async (id: string) => {
  const { access_token } = await getAccessToken();

  if (!access_token) {
    return new Response(JSON.stringify({ tempo: 120 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  return fetch(`https://api.spotify.com/v1/audio-features/${id}`, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
    cache: "no-store",
  });
};


/**
 * Extracts a dominant/vibrant color from an image URL using offscreen canvas.
 * Applies the color to document CSS variables for seamless atmospheric transitions.
 */

export const extractAccentColor = async (imageUrl: string): Promise<string | null> => {
  if (typeof window === "undefined") return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        // Downscale for speed and averaging
        canvas.width = 32;
        canvas.height = 32;
        ctx.drawImage(img, 0, 0, 32, 32);

        const imgData = ctx.getImageData(0, 0, 32, 32).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;

        // Sample pixels, ignoring near-black and near-white to find true vibrant accent
        for (let i = 0; i < imgData.length; i += 16) {
          const pr = imgData[i];
          const pg = imgData[i + 1];
          const pb = imgData[i + 2];
          const brightness = (pr * 299 + pg * 587 + pb * 114) / 1000;

          // Filter out extreme black or white
          if (brightness > 35 && brightness < 225) {
            r += pr;
            g += pg;
            b += pb;
            count++;
          }
        }

        if (count === 0) {
          resolve(null);
          return;
        }

        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);

        // Boost saturation slightly if color is too muddy
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (max - min < 20) {
          // If greyish, gently tint towards silver-blue
          r = Math.min(255, r + 15);
          g = Math.min(255, g + 25);
          b = Math.min(255, b + 45);
        }

        const rgbStr = `${r}, ${g}, ${b}`;
        resolve(rgbStr);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      resolve(null);
    };

    img.src = imageUrl;
  });
};

export const applyMusicAtmosphere = (rgb: string | null) => {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  if (!rgb) {
    // Reset to obsidian silver
    root.style.removeProperty("--music-accent");
    root.style.removeProperty("--music-glow");
    return;
  }

  root.style.setProperty("--music-accent", rgb);
  root.style.setProperty("--music-glow", `rgba(${rgb}, 0.14)`);
};


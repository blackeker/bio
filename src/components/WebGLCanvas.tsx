"use client";

import React, { useEffect, useRef } from "react";
import { FLOWER_THEMES, FlowerTheme } from "@/lib/flowerTheme";

export type { FlowerTheme };

export interface HotspotTarget {
  id: string;
  pos: [number, number, number];
}

export const FLOWER_HOTSPOTS: HotspotTarget[] = [
  { id: "profile", pos: [-0.52, 0.8, 0] },
  { id: "music", pos: [0.52, 0.18, 0.28] },
  { id: "projects", pos: [-0.6, -0.85, 0.12] },
  { id: "github", pos: [0.34, 1.2, -0.3] },
];

export const FLOWER_SPECIES_NAMES = ["Zambak", "Gül", "Ayçiçeği", "Sakura"] as const;

// 0-3 are the flower species, 4-6 are abstract non-flower objects.
export const SCENE_OBJECT_NAMES = [
  "Zambak",
  "Gül",
  "Ayçiçeği",
  "Sakura",
  "Kristal",
  "Orbit",
  "Galaksi",
] as const;

export const FLOWER_SPECIES_COUNT = FLOWER_SPECIES_NAMES.length;
export const SCENE_OBJECT_COUNT = SCENE_OBJECT_NAMES.length;

export const SCENE_OBJECT_HINTS: Record<number, string> = {
  4: "Işıldayan kristal kümesi",
  5: "Yörüngelerinde dönen enerji küresi",
  6: "Sarmal bir galaksi diski",
};

interface WebGLCanvasProps {
  paused?: boolean;
  bpm?: number;
  speciesIndex?: number;
  paletteIndex?: number;
  focusedHotspotId?: string | null;
  resetViewSignal?: number;
  didDragRef?: React.MutableRefObject<boolean>;
  onThemeChange?: (theme: FlowerTheme) => void;
  hotspotRefs?: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}

export function WebGLCanvas({
  paused = false,
  bpm = 0,
  speciesIndex = 0,
  paletteIndex = 0,
  focusedHotspotId = null,
  resetViewSignal = 0,
  didDragRef,
  onThemeChange,
  hotspotRefs,
}: WebGLCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  const bpmRef = useRef(bpm);
  const speciesRef = useRef(speciesIndex);
  const focusedRef = useRef<string | null>(focusedHotspotId);
  const hotspotRefsRef = useRef(hotspotRefs);
  const cameraRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    zoom: 1,
    targetZoom: 1,
  });

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    speciesRef.current = speciesIndex;
  }, [speciesIndex]);

  useEffect(() => {
    focusedRef.current = focusedHotspotId;
  }, [focusedHotspotId]);

  useEffect(() => {
    if (resetViewSignal > 0) {
      cameraRef.current.targetYaw = 0;
      cameraRef.current.targetPitch = 0;
      cameraRef.current.targetZoom = 1;
    }
  }, [resetViewSignal]);

  useEffect(() => {
    hotspotRefsRef.current = hotspotRefs;
  }, [hotspotRefs]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    const gl = cv.getContext("webgl", {
      antialias: true,
      alpha: false,
    });
    if (!gl) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const TAU = Math.PI * 2;
    let _s = 20261110;
    function rand() {
      _s = (_s * 1664525 + 1013904223) >>> 0;
      return _s / 4294967296;
    }
    const rnd = (a: number, b: number) => a + rand() * (b - a);
    const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
    const smooth = (a: number, b: number, x: number) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    const mix3 = (a: number[], b: number[], t: number) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    const norm = (v: number[]) => {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    const cross = (a: number[], b: number[]) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const LIGHT = norm([-0.35, 0.55, 0.78]);

    const PTS: number[] = [];
    const HAIR: number[] = [];
    const CONN: number[] = [];
    const surfSamples: number[][] = [];
    
    let currentSpec = speciesRef.current;
    let morphVal = 0;
    let isMorphing = false;

    function put(
      arr: number[],
      p: number[],
      c: number[],
      v: number[],
      seed: number,
      flag: number
    ) {
      arr.push(p[0], p[1], p[2], c[0], c[1], c[2], v[0], v[1], v[2], seed, flag);
    }

    function frame(center: number[], axis: number[]) {
      const Z = norm(axis);
      let X = cross([0, 1, 0], Z);
      if (Math.hypot(X[0], X[1], X[2]) < 1e-3) X = [1, 0, 0];
      X = norm(X);
      const Y = cross(Z, X);
      return {
        pt: (p: number[]) => [
          center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
          center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
          center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
        ],
        dir: (p: number[]) => [
          X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
          X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
          X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
        ],
      };
    }

    interface PetalOpts {
      L: number;
      W: number;
      az: number;
      phi0: number;
      a1: number;
      a2: number;
      tw: number;
      bend: number;
      k: number;
      ruf: number;
      fr: number;
      ph: number;
    }

    function petalSurface(o: PetalOpts) {
      const N = 140;
      const R = new Float32Array(N + 1);
      const Zt = new Float32Array(N + 1);
      const PH = new Float32Array(N + 1);
      let r = 0.03 * o.L;
      let z = 0;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const ph = o.phi0 + o.a1 * u + o.a2 * u * u * u;
        R[i] = r;
        Zt[i] = z;
        PH[i] = ph;
        r += (Math.sin(ph) * o.L) / N;
        z += (Math.cos(ph) * o.L) / N;
      }
      const ca = Math.cos(o.az);
      const sa = Math.sin(o.az);
      const width = (u: number) =>
        o.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.78)), 0.72);

      function pos(u: number, v: number) {
        const uc = clamp(u, 0, 1);
        const f = uc * N;
        const i = Math.min(N - 1, f | 0);
        const t = f - i;
        const rr = R[i] + (R[i + 1] - R[i]) * t;
        const zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t;
        const ph = PH[i] + (PH[i + 1] - PH[i]) * t;
        const w = width(uc);
        const nr = -Math.cos(ph);
        const nz = Math.sin(ph);
        const tw = o.tw * uc;
        const ct = Math.cos(tw);
        const st = Math.sin(tw);
        const off =
          w *
          (-o.k * v * v +
            o.ruf * Math.sin(uc * o.fr + o.ph + v * 1.3) * v * v * smooth(0.15, 0.6, uc) +
            o.ruf *
              0.5 *
              Math.sin(uc * o.fr * 2.3 + o.ph * 2 - v * 2.0) *
              Math.abs(v) *
              v *
              v *
              uc -
            0.1 * Math.exp(-(v * v) / 0.02));
        const sv = v * w;
        const sideAmt = sv * ct - off * st;
        const nAmt = sv * st + off * ct;
        const rad = rr + nr * nAmt;
        const zloc = zz + nz * nAmt;
        const tang = sideAmt + o.bend * uc * uc * o.L;
        return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
      }

      function inner(u: number) {
        const i = Math.round(clamp(u, 0, 1) * N);
        const ph = PH[i];
        return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)];
      }
      return { pos, width, inner };
    }

    const PALETTES = [
      {
        // Midnight Blue / Ice Lily
        crimson: [0.08, 0.25, 0.78],
        pink: [0.25, 0.58, 0.96],
        pale: [0.85, 0.94, 1.0],
        deep: [0.02, 0.06, 0.35],
        nectar: [0.45, 0.88, 0.95],
        backPink: [0.28, 0.45, 0.78],
        backGreen: [0.24, 0.52, 0.58],
        wiltY: [0.35, 0.65, 0.88],
        wiltP: [0.25, 0.42, 0.72],
        leafD: [0.06, 0.20, 0.18],
        leafL: [0.18, 0.46, 0.40],
      },
      {
        // Violet / Lavender Lily
        crimson: [0.48, 0.12, 0.78],
        pink: [0.76, 0.42, 0.96],
        pale: [0.95, 0.88, 1.0],
        deep: [0.20, 0.02, 0.38],
        nectar: [0.92, 0.78, 0.35],
        backPink: [0.58, 0.38, 0.78],
        backGreen: [0.42, 0.56, 0.48],
        wiltY: [0.78, 0.68, 0.35],
        wiltP: [0.55, 0.36, 0.70],
        leafD: [0.08, 0.22, 0.14],
        leafL: [0.26, 0.48, 0.30],
      },
      {
        // Golden / Amber Sun-Lily
        crimson: [0.85, 0.38, 0.06],
        pink: [0.98, 0.68, 0.22],
        pale: [1.0, 0.94, 0.78],
        deep: [0.42, 0.12, 0.01],
        nectar: [0.98, 0.90, 0.30],
        backPink: [0.82, 0.54, 0.26],
        backGreen: [0.58, 0.66, 0.28],
        wiltY: [0.88, 0.76, 0.26],
        wiltP: [0.72, 0.44, 0.20],
        leafD: [0.12, 0.26, 0.08],
        leafL: [0.34, 0.54, 0.18],
      },
      {
        // Sakura / Pearl Lily
        crimson: [0.88, 0.35, 0.55],
        pink: [0.98, 0.68, 0.80],
        pale: [1.0, 0.94, 0.96],
        deep: [0.52, 0.12, 0.28],
        nectar: [0.95, 0.84, 0.38],
        backPink: [0.86, 0.58, 0.68],
        backGreen: [0.55, 0.68, 0.40],
        wiltY: [0.90, 0.78, 0.42],
        wiltP: [0.78, 0.48, 0.58],
        leafD: [0.10, 0.25, 0.10],
        leafL: [0.30, 0.50, 0.22],
      },
    ];
    const safePaletteIdx =
      typeof paletteIndex === "number"
        ? ((paletteIndex % PALETTES.length) + PALETTES.length) % PALETTES.length
        : 0;
    const C = PALETTES[safePaletteIdx];
    const THEME_NAMES: FlowerTheme[] = ["blue", "violet", "amber", "rose"];
    const clearRgb = FLOWER_THEMES[safePaletteIdx]?.clearRgb ?? [0.022, 0.022, 0.028];
    onThemeChange?.(THEME_NAMES[safePaletteIdx]);

    function addPetal(
      fr: ReturnType<typeof frame>,
      o: PetalOpts,
      mode: "lily" | "wilt" | "leaf",
      nPts: number,
      nHair: number
    ) {
      const S = petalSurface(o);
      const spots: number[][] = [];
      if (mode !== "leaf") {
        for (let i = 0; i < (mode === "lily" ? 110 : 40); i++) {
          spots.push([
            0.07 + 0.62 * Math.pow(rand(), 1.25),
            rnd(-0.8, 0.8),
            rnd(0.004, 0.011) * o.L,
          ]);
        }
      }

      for (let i = 0; i < nPts; i++) {
        const u = Math.pow(rand(), 0.85);
        const v = rnd(-1, 1);
        const av = Math.abs(v);
        const P = S.pos(u, v);
        const e = 0.004;
        const Pu = S.pos(u + e, v);
        const Pv = S.pos(u, v + e);
        let nl = norm(
          cross(
            [Pu[0] - P[0], Pu[1] - P[1], Pu[2] - P[2]],
            [Pv[0] - P[0], Pv[1] - P[1], Pv[2] - P[2]]
          )
        );
        const ni = S.inner(u);
        if (nl[0] * ni[0] + nl[1] * ni[1] + nl[2] * ni[2] < 0) {
          nl = [-nl[0], -nl[1], -nl[2]];
        }
        let n = fr.dir(nl);
        const W = fr.pt(P);
        const front = n[2] > 0;
        if (!front) n = [-n[0], -n[1], -n[2]];
        let c: number[];

        if (mode === "leaf") {
          c = mix3(C.leafD, C.leafL, 0.25 + 0.5 * rand() * u);
          if (av < 0.06) c = mix3(c, C.leafL, 0.6);
        } else if (mode === "wilt") {
          c = mix3(
            C.wiltY,
            C.wiltP,
            smooth(0.25, 0.9, av) * 0.8 + 0.15 * Math.sin(u * 9 + v * 3)
          );
          c = mix3(c, C.pale, smooth(0.86, 1, av) * 0.8);
        } else if (front) {
          c = mix3(C.crimson, C.pink, smooth(0.3, 0.85, av));
          if (av < 0.12 && u > 0.25) c = mix3(c, C.deep, 0.35 * (1 - av / 0.12));
          c = mix3(
            c,
            C.pale,
            Math.max(smooth(0.8, 1, av), smooth(0.86, 1, u) * 0.6)
          );
          const nect =
            (1 - smooth(0.12, 0.5, u)) * (1 - smooth(0.08, 0.3 + 0.2 * (1 - u), av));
          c = mix3(c, C.nectar, nect);
        } else {
          c = mix3(C.backPink, C.backGreen, (1 - smooth(0, 0.35, av)) * 0.75);
          c = mix3(c, C.pale, smooth(0.8, 1, av) * 0.7);
        }

        if (mode !== "leaf" && (front || mode === "wilt")) {
          const w = S.width(u);
          for (let s = 0; s < spots.length; s++) {
            const sp = spots[s];
            const du = (u - sp[0]) * o.L;
            const dv = (v - sp[1]) * w;
            if (du * du * 0.5 + dv * dv < sp[2] * sp[2]) {
              c = mix3(c, C.deep, mode === "lily" ? 0.9 : 0.5);
              break;
            }
          }
        }

        const diff = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        let sh =
          (0.36 + 0.8 * diff) *
          (0.55 + 0.45 * smooth(0, 0.3, u)) *
          (0.84 + 0.3 * rand());
        if (rand() < 0.04) sh *= 1.5;
        c = [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)];
        put(PTS, W, c, [0, 0, 0], rand(), 0);
        if (i % 14 === 0) surfSamples.push(W);
      }

      for (let i = 0; i < nHair; i++) {
        const u = 0.06 + 0.94 * Math.pow(rand(), 0.8);
        const v = rand() < 0.5 ? -1 : 1;
        const P = S.pos(u, v);
        const Q = S.pos(Math.min(1.02, u + 0.03 * rnd(-1, 2)), v * 1.3);
        let d = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
        d = norm([
          d[0] + rnd(-0.45, 0.45),
          d[1] + rnd(-0.45, 0.45),
          d[2] + rnd(-0.45, 0.45),
        ]);
        const len =
          o.L *
          rnd(0.025, 0.075) *
          (rand() < 0.08 ? 2.2 : 1) *
          (mode === "leaf" ? 0.6 : 1);
        const W = fr.pt(P);
        const V = fr.dir(d).map((x) => x * len);
        const base =
          mode === "leaf"
            ? [0.45, 0.6, 0.3]
            : mode === "wilt"
            ? [0.95, 0.88, 0.6]
            : [0.97, 0.8, 0.86];
        const tip = mode === "leaf" ? [0.7, 0.8, 0.55] : [1, 0.95, 0.96];
        const seed = rand();
        put(HAIR, W, base, V, seed, 0);
        put(HAIR, W, tip, V, seed, 1);
      }
    }

    function petalOpts(L: number, az: number, inner: boolean, droop: boolean): PetalOpts {
      return {
        L: L * rnd(0.9, 1.06),
        W: L * (inner ? rnd(0.2, 0.235) : rnd(0.15, 0.18)),
        az,
        phi0: droop ? rnd(0.05, 0.25) : rnd(0.7, 0.9),
        a1: droop ? rnd(0.3, 0.7) : rnd(0.9, 1.25),
        a2: droop ? rnd(0.2, 1.2) : rnd(1.2, 2.3),
        tw: rnd(-1, 1),
        bend: rnd(-0.18, 0.18),
        k: rnd(0.22, 0.4),
        ruf: rnd(0.16, 0.3),
        fr: rnd(16, 26),
        ph: rnd(0, TAU),
      };
    }

    function addStamens(fr: ReturnType<typeof frame>, L: number) {
      const base = rnd(0, TAU);
      for (let i = 0; i < 7; i++) {
        const pist = i === 6;
        const a = pist ? rnd(0, TAU) : base + (i * TAU) / 6 + rnd(-0.25, 0.25);
        const len = L * (pist ? 0.78 : rnd(0.55, 0.68));
        const spread = pist ? 0.12 : rnd(0.28, 0.42);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const at = (t: number) => {
          const r = spread * len * t * t;
          const z = len * t * (1 - 0.15 * t);
          return [ca * r, sa * r, z];
        };
        for (let k = 0; k < 520; k++) {
          const t = rand();
          const p = at(t);
          const j = 0.007 * L;
          const c = pist
            ? [0.72, 0.8, 0.42]
            : mix3([0.8, 0.86, 0.36], [0.97, 0.8, 0.2], t);
          const sh = rnd(0.7, 1.15);
          put(
            PTS,
            fr.pt([p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)]),
            c.map((x) => Math.min(1, x * sh)),
            [0, 0, 0],
            rand(),
            0
          );
        }
        const tip = at(1);
        const t0 = at(0.96);
        const ax = norm([tip[0] - t0[0], tip[1] - t0[1], tip[2] - t0[2]]);
        const side = norm(cross(ax, [ca, sa, 0.3]));
        for (let k = 0; k < (pist ? 160 : 420); k++) {
          const s = rnd(-1, 1);
          const th = rnd(0, TAU);
          const rr = (pist ? 0.022 : 0.02) * L * Math.sqrt(1 - s * s);
          const along = pist ? ax : side;
          const o2 = cross(along, pist ? side : ax);
          const hl = (pist ? 0.02 : 0.075) * L;
          const p = [0, 1, 2].map(
            (q) =>
              tip[q] +
              along[q] * s * hl +
              (o2[q] * Math.cos(th) + (pist ? side[q] : ax[q]) * Math.sin(th)) * rr
          );
          const c = pist
            ? [0.45, 0.5, 0.22]
            : mix3([0.55, 0.2, 0.05], [0.9, 0.5, 0.15], rand());
          put(PTS, fr.pt(p), c, [0, 0, 0], rand(), 0);
        }
      }
    }

    function addLily(
      center: number[],
      axis: number[],
      L: number,
      opts: { wilt?: boolean; n?: number } = {}
    ) {
      const fr = frame(center, axis);
      const base = rnd(0, TAU);
      const droop = !!opts.wilt;
      const n = opts.n || 15000;
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 3; i++) {
          const az = base + (i * TAU) / 3 + (k ? TAU / 6 : 0) + rnd(-0.12, 0.12);
          addPetal(
            fr,
            petalOpts(L, az, k === 1, droop),
            droop ? "wilt" : "lily",
            k ? n : (n * 0.8) | 0,
            droop ? 400 : 700
          );
        }
      }
      if (!droop) addStamens(fr, L);
    }

    function addLeaf(origin: number[], axis: number[], az: number, L: number) {
      const fr = frame(origin, axis);
      addPetal(
        fr,
        {
          L,
          W: L * 0.13,
          az,
          phi0: rnd(0.9, 1.3),
          a1: rnd(0.2, 0.6),
          a2: rnd(0, 0.5),
          tw: rnd(-0.5, 0.5),
          bend: rnd(-0.1, 0.1),
          k: 0.5,
          ruf: 0.05,
          fr: 9,
          ph: rnd(0, TAU),
        },
        "leaf",
        6500,
        160
      );
    }

    function addBud(center: number[], axis: number[], L: number) {
      const fr = frame(center, axis);
      for (let i = 0; i < 9000; i++) {
        const s = rand();
        const th = rnd(0, TAU);
        const rib = Math.cos(3 * th);
        const rad =
          0.17 * L * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 0.8) * (1 + 0.1 * rib);
        const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
        let n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.25 - s * 0.5]));
        if (n[2] < 0) n = n.map((x) => -x);
        let c = mix3([0.28, 0.46, 0.14], [0.88, 0.84, 0.3], smooth(0.05, 0.55, s));
        if (rib < -0.75) c = mix3(c, [0.3, 0.4, 0.1], 0.6);
        const sh =
          (0.3 + 0.8 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])) *
          rnd(0.85, 1.15);
        put(
          PTS,
          p,
          c.map((x) => Math.min(1, x * sh)),
          [0, 0, 0],
          rand(),
          0
        );
        if (i % 14 === 0) surfSamples.push(p);
        if (i % 22 === 0) {
          const d = fr
            .dir(norm([Math.cos(th) + rnd(-0.4, 0.4), Math.sin(th) + rnd(-0.4, 0.4), rnd(-0.3, 0.5)]))
            .map((x) => x * L * rnd(0.02, 0.05));
          const seed = rand();
          put(HAIR, p, [0.9, 0.88, 0.5], d, seed, 0);
          put(HAIR, p, [1, 1, 0.85], d, seed, 1);
        }
      }
    }

    function addStem(a: number[], ctrl: number[], b: number[], rad: number) {
      for (let i = 0; i < 4200; i++) {
        const t = rand();
        const m = 1 - t;
        const th = rnd(0, TAU);
        const c = [0, 1, 2].map((q) => m * m * a[q] + 2 * m * t * ctrl[q] + t * t * b[q]);
        const n = [Math.cos(th), 0, Math.sin(th)];
        const p = [c[0] + n[0] * rad, c[1], c[2] + n[2] * rad];
        const sh =
          (0.25 + 0.75 * Math.max(0, n[0] * LIGHT[0] + Math.abs(n[2]) * LIGHT[2])) *
          rnd(0.8, 1.15);
        put(PTS, p, [0.22 * sh, 0.42 * sh, 0.13 * sh], [0, 0, 0], rand(), 0);
        if (i % 40 === 0) surfSamples.push(p);
      }
    }

    function addRose(center: number[], axis: number[], L: number) {
      const fr = frame(center, axis);
      const layers = 5;
      for (let layer = 0; layer < layers; layer++) {
        const count = 4 + layer * 2;
        const t = layer / (layers - 1);
        for (let i = 0; i < count; i++) {
          const az = (i * TAU) / count + layer * 0.55 + rnd(-0.1, 0.1);
          addPetal(
            fr,
            {
              L: L * (0.45 + 0.55 * t),
              W: L * (0.32 + 0.15 * t),
              az,
              phi0: 0.15 + 0.45 * t,
              a1: 0.4 + 0.6 * t,
              a2: 0.3 + 0.8 * t,
              tw: rnd(-0.35, 0.35),
              bend: rnd(-0.08, 0.08),
              k: 0.55 - 0.15 * t,
              ruf: 0.12 + 0.12 * t,
              fr: 12,
              ph: rnd(0, TAU),
            },
            "lily",
            2200,
            120
          );
        }
      }
    }

    function addSunflower(center: number[], axis: number[], L: number) {
      const fr = frame(center, axis);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      // Fibonacci seed center
      for (let i = 0; i < 4500; i++) {
        const r = 0.38 * L * Math.sqrt(i / 4500);
        const th = i * goldenAngle;
        const z = 0.08 * L * Math.cos((r / (0.38 * L)) * Math.PI * 0.5);
        const p = fr.pt([r * Math.cos(th), r * Math.sin(th), z]);
        const c = mix3([0.18, 0.08, 0.02], [0.55, 0.32, 0.06], r / (0.38 * L));
        put(PTS, p, c, [0, 0, 0], rand(), 0);
        if (i % 18 === 0) surfSamples.push(p);
      }
      // Radiating ray petals
      const petalCount = 24;
      for (let i = 0; i < petalCount; i++) {
        const az = (i * TAU) / petalCount + rnd(-0.03, 0.03);
        addPetal(
          fr,
          {
            L: L * rnd(0.85, 1.0),
            W: L * 0.11,
            az,
            phi0: 1.35 + rnd(-0.1, 0.1),
            a1: 0.25,
            a2: 0.15,
            tw: rnd(-0.15, 0.15),
            bend: rnd(-0.05, 0.05),
            k: 0.2,
            ruf: 0.06,
            fr: 10,
            ph: rnd(0, TAU),
          },
          "lily",
          1600,
          90
        );
      }
    }

    function addSakura(center: number[], axis: number[], L: number) {
      const fr = frame(center, axis);
      const base = rnd(0, TAU);
      for (let i = 0; i < 5; i++) {
        const az = base + (i * TAU) / 5 + rnd(-0.05, 0.05);
        addPetal(
          fr,
          {
            L: L * rnd(0.92, 1.05),
            W: L * 0.34,
            az,
            phi0: 1.05,
            a1: 0.35,
            a2: 0.25,
            tw: rnd(-0.12, 0.12),
            bend: 0,
            k: 0.28,
            ruf: 0.08,
            fr: 14,
            ph: rnd(0, TAU),
          },
          "lily",
          3200,
          180
        );
      }
      addStamens(fr, L * 0.55);
    }

    // ---------- Non-flower scene objects ----------

    /**
     * Faceted crystal shard: a hexagonal prism body capped by a sharp apex,
     * with flat shaded facets and a thin bright bevel along each edge.
     */
    function addCrystal(
      origin: number[],
      axis: number[],
      L: number,
      rad: number,
      coreCol: number[],
      edgeCol: number[]
    ) {
      const fr = frame(origin, axis);
      const sides = 6;
      const spin = rnd(0, TAU);
      const ring = (z: number, rr: number) =>
        Array.from({ length: sides }, (_, i) => {
          const a = spin + (i / sides) * TAU;
          return [Math.cos(a) * rr, Math.sin(a) * rr, z];
        });

      const zBody = L * 0.62;
      const rBase = rad * 0.78;
      const rTop = rad * 0.92;
      const lower = ring(0, rBase);
      const upper = ring(zBody, rTop);
      const apex: number[] = [rnd(-0.02, 0.02) * rad, rnd(-0.02, 0.02) * rad, L];
      const foot: number[] = [0, 0, -L * 0.16];

      const facet = (tri: number[][], tone: number, density: number) => {
        const [p0, p1, p2] = tri;
        let n = norm(
          cross(
            [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]],
            [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]]
          )
        );
        if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
        // Crystals are translucent, so keep plenty of ambient and only
        // let the lit facets jump brighter.
        const lit = 0.62 + 0.55 * Math.max(0, fr.dir(n)[0] * LIGHT[0] + fr.dir(n)[1] * LIGHT[1] + fr.dir(n)[2] * LIGHT[2]);
        for (let k = 0; k < density; k++) {
          let u = rand();
          let v = rand();
          if (u + v > 1) {
            u = 1 - u;
            v = 1 - v;
          }
          const p = [0, 1, 2].map(
            (q) => p0[q] + (p1[q] - p0[q]) * u + (p2[q] - p0[q]) * v
          );
          // Flat facets: shading is constant, only a soft sheen varies.
          const sheen = 0.94 + 0.1 * rand();
          const tint = mix3(coreCol, edgeCol, tone);
          put(
            PTS,
            fr.pt(p),
            tint.map((x) => Math.min(1, x * lit * sheen)),
            [0, 0, 0],
            rand(),
            0
          );
          if (k % 40 === 0) surfSamples.push(fr.pt(p));
        }
      };

      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        // Prism side: two triangles form a clean quad.
        facet([lower[i], lower[j], upper[j]], 0.35, 1800);
        facet([lower[i], upper[j], upper[i]], 0.35, 1800);
        // Tapered tip.
        facet([upper[i], upper[j], apex], 0.05, 2200);
        // Underside cap, mostly hidden but keeps the base solid.
        facet([lower[i], foot, lower[j]], 0.8, 420);
      }

      // Bright bevel line along each vertical edge: makes facets pop.
      for (let i = 0; i < sides; i++) {
        const a = upper[i];
        const b = lower[i];
        for (let k = 0; k < 260; k++) {
          const t = rand();
          const p = [0, 1, 2].map((q) => b[q] + (a[q] - b[q]) * t);
          const outward = norm([p[0], p[1], 0.15]);
          const P = fr.pt([p[0] + outward[0] * rad * 0.02, p[1] + outward[1] * rad * 0.02, p[2]]);
          put(
            PTS,
            P,
            mix3(coreCol, edgeCol, 0.45).map((x) => Math.min(1, x * 1.12)),
            [0, 0, 0],
            rand(),
            0
          );
        }
        // Tip highlight
        for (let k = 0; k < 90; k++) {
          const t = Math.pow(rand(), 1.4);
          const p = [0, 1, 2].map((q) => a[q] + (apex[q] - a[q]) * t);
          put(
            PTS,
            fr.pt(p),
            mix3(coreCol, [1, 1, 1], 0.22 * (1 - t)).map((x) => Math.min(1, x * 1.08)),
            [0, 0, 0],
            rand(),
            0
          );
        }
      }

      // Subtle inner glow so the shard reads as translucent, not hollow.
      for (let k = 0; k < 900; k++) {
        const t = Math.pow(rand(), 0.8);
        const j = rad * 0.16 * (1 - t * 0.75);
        const p = [rnd(-j, j), rnd(-j, j), t * L * 0.6];
        put(
          PTS,
          fr.pt(p),
          mix3(coreCol, [1, 1, 1], 0.2).map((x) => Math.min(1, x * 0.9)),
          [0, 0, 0],
          rand(),
          0
        );
      }
    }

    // Occluding sphere used by the "Orbit" object: back-facing and interior
    // points are dropped so the planet reads as a solid body instead of a
    // transparent tangle of dots.
    let sphereCull: { c: number[]; r: number } | null = null;

    /** Energy sphere with subtle latitude bands and thin, gapped rings. */
    function addOrb(center: number[], R: number, shell: number[], glow: number[]) {
      const shellPts = 42000;
      for (let i = 0; i < shellPts; i++) {
        // Fibonacci sphere for even coverage
        const y = 1 - (i / shellPts) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const th = i * Math.PI * (3 - Math.sqrt(5));
        const n = [Math.cos(th) * r, y, Math.sin(th) * r];
        // Jitter breaks up the regular lattice so the surface reads smooth.
        const j = R * 0.016;
        const P = [
          center[0] + n[0] * R + rnd(-j, j),
          center[1] + n[1] * R + rnd(-j, j),
          center[2] + n[2] * R + rnd(-j, j),
        ];
        // Faint cloud banding, warm at the equator, cooler toward the poles.
        const band = Math.sin(y * 6.2 + 0.6) * 0.5 + 0.5;
        const polar = Math.pow(Math.abs(y), 1.6);
        let c = mix3(shell, glow, 0.1 + 0.26 * band * (1 - polar * 0.75));
        c = mix3(c, [1, 1, 1], 0.05 + 0.05 * rand());
        put(PTS, P, c, [0, 0, 0], rand(), 0);
        if (i % 40 === 0) surfSamples.push(P);
      }

      // Thin rings: slightly eccentric, with gaps and density falloff.
      const ringSpecs = [
        { r0: 1.36, r1: 1.5, bright: 0.8, tilt: 0.2 },
        { r0: 1.56, r1: 1.63, bright: 0.45, tilt: 0.24 },
        { r0: 1.72, r1: 1.9, bright: 0.6, tilt: 0.28 },
      ];
      for (let ring = 0; ring < ringSpecs.length; ring++) {
        const spec = ringSpecs[ring];
        const ct = Math.cos(spec.tilt);
        const st = Math.sin(spec.tilt);
        const count = 7000;
        for (let i = 0; i < count; i++) {
          const a = rnd(0, TAU);
          const rr = R * (spec.r0 + (spec.r1 - spec.r0) * Math.pow(rand(), 0.7));
          const ecc = 1 + 0.03 * Math.cos(a * 2 + ring);
          const x = Math.cos(a) * rr * ecc;
          const z = Math.sin(a) * rr;
          const thick = R * 0.006 * (0.4 + rand());
          const local = [
            x,
            rnd(-thick, thick) + z * st * 0.35,
            z * ct,
          ];
          const P = [center[0] + local[0], center[1] + local[1], center[2] + local[2]];

          // Planet shadow: cast a cylinder along the light direction.
          let shadow = 1;
          const along = local[0] * LIGHT[0] + local[1] * LIGHT[1] + local[2] * LIGHT[2];
          if (along < 0) {
            const perp0 = local[0] - along * LIGHT[0];
            const perp1 = local[1] - along * LIGHT[1];
            const perp2 = local[2] - along * LIGHT[2];
            const perpDist = Math.hypot(perp0, perp1, perp2);
            shadow = smooth(R * 0.92, R * 1.06, perpDist) * 0.82 + 0.18;
          }

          const density = 0.55 + 0.45 * Math.sin(a * 7 + ring * 2);
          const c = mix3(glow, [1, 1, 1], 0.22 * spec.bright).map((v) =>
            Math.min(1, v * (0.55 + 0.55 * density) * spec.bright * shadow)
          );
          put(PTS, P, c, [0, 0, 0], rand(), 0);
          if (i % 26 === 0) surfSamples.push(P);
        }
      }

      sphereCull = { c: [center[0], center[1], center[2]], r: R };
    }

    /** Spiral galaxy: warm bulge, cool outer arms, dust lanes and star knots. */
    function addGalaxy(center: number[], L: number) {
      const arms = 3;
      const spin = 2.9;
      const count = 76000;
      // Tilt the disc plane toward the viewer so the spiral reads face-on.
      const ct = Math.cos(0.95);
      const st = Math.sin(0.95);
      const tilt = (p: number[]) => [
        center[0] + p[0],
        center[1] + p[1] * ct + p[2] * st,
        center[2] - p[1] * st + p[2] * ct,
      ];

      const CORE = [1.0, 0.94, 0.8];
      const INNER = [1.0, 0.86, 0.62];
      const MID = [0.86, 0.84, 0.92];
      const OUTER = [0.62, 0.74, 1.0];
      const KNOT = [1.0, 0.66, 0.82];

      for (let i = 0; i < count; i++) {
        const t = Math.pow(rand(), 0.68);
        const arm = (rand() * arms) | 0;
        const spread = (1 - t * 0.62) * 0.3;
        const a = (arm / arms) * TAU + t * spin + rnd(-spread, spread);
        const r = L * (0.03 + t * 1.04) * rnd(0.975, 1.025);
        const thick = L * (0.006 + 0.045 * (1 - t));
        const P = tilt([
          Math.cos(a) * r + rnd(-0.01, 0.01),
          rnd(-thick, thick),
          Math.sin(a) * r + rnd(-0.01, 0.01),
        ]);

        let c: number[];
        if (t < 0.1) c = mix3(CORE, INNER, t / 0.1);
        else if (t < 0.3) c = mix3(INNER, MID, (t - 0.1) / 0.2);
        else c = mix3(MID, OUTER, smooth(0.3, 0.95, t));

        // Dust lanes cut darker streaks just inside each arm.
        if (rand() < 0.07) c = mix3(c, [0.32, 0.28, 0.38], 0.55);
        // Star-forming knots pop warm pink along the mid arms.
        if (t > 0.25 && t < 0.7 && rand() < 0.012) {
          c = KNOT;
        }
        // Cloud clumping: gentle brightness variation along each arm.
        const clump =
          0.82 +
          0.14 * Math.sin(a * 9.0 + arm * 2.1) * Math.sin(a * 3.4 - 1.1) +
          0.08 * Math.sin(a * 23.0 + t * 12.0);
        const edgeFade = 1 - smooth(0.86, 1.0, t) * 0.4;
        const sh = Math.max(0.62, rnd(0.78, 1.2) * (0.62 + 0.55 * (1 - t)) * clump) * edgeFade;
        put(PTS, P, c.map((x) => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
        if (i % 70 === 0) surfSamples.push(P);
      }

      // Soft inter-arm haze, fading toward the rim.
      for (let i = 0; i < 16000; i++) {
        const t = Math.pow(rand(), 1.7);
        const a = rnd(0, TAU);
        const r = L * (0.05 + t * 0.94);
        const P = tilt([Math.cos(a) * r, rnd(-1, 1) * L * 0.012, Math.sin(a) * r]);
        const fade = 1 - smooth(0.42, 0.98, t);
        const c = mix3([0.3, 0.3, 0.42], OUTER, 0.3 * rand()).map((x) =>
          Math.min(1, x * 0.34 * fade)
        );
        put(PTS, P, c, [0, 0, 0], rand(), 0);
      }

      // Bright bulge.
      for (let i = 0; i < 12000; i++) {
        const d = norm([rnd(-1, 1), rnd(-1, 1) * 0.42, rnd(-1, 1)]);
        const rr = L * 0.2 * Math.pow(rand(), 1.8);
        const P = tilt([d[0] * rr, d[1] * rr, d[2] * rr]);
        const c = mix3(CORE, [1, 1, 1], 0.25 + 0.4 * rand());
        put(PTS, P, c, [0, 0, 0], rand(), 0);
      }
    }

    const activeHotspots: HotspotTarget[] = [
      { id: "profile", pos: [-0.52, 0.8, 0] },
      { id: "music", pos: [0.52, 0.18, 0.28] },
      { id: "projects", pos: [-0.6, -0.85, 0.12] },
      { id: "github", pos: [0.34, 1.2, -0.3] },
    ];

    function buildScene(speciesIdx: number) {
      const species =
        typeof speciesIdx === "number"
          ? ((speciesIdx % SCENE_OBJECT_COUNT) + SCENE_OBJECT_COUNT) % SCENE_OBJECT_COUNT
          : Math.floor(Math.random() * SCENE_OBJECT_COUNT);
      
      // Reset collections before building
      PTS.length = 0;
      HAIR.length = 0;
      CONN.length = 0;
      surfSamples.length = 0;

      const root = [0.12, -2.5, -0.35];

      if (species === 0) {
        // Species 0: Classic Lily Cluster
        const F = [
          { c: [-0.52, 0.8, 0], a: [-0.72, 0.28, 0.63], L: 1.15 },
          { c: [0.52, 0.18, 0.28], a: [0.3, 0.02, 0.95], L: 1.2 },
          { c: [-0.6, -0.85, 0.12], a: [-0.42, -0.5, 0.75], L: 1.18 },
        ];
        const wilt = { c: [0.78, -0.8, -0.1], a: [0.22, -0.95, 0.2], L: 0.95 };
        const bud = { c: [0.34, 1.2, -0.3], a: [0.25, 0.95, 0.15], L: 0.72 };

        for (const f of [...F, wilt, bud]) {
          const ax = norm(f.a);
          const back = [f.c[0] - ax[0] * 0.7, f.c[1] - ax[1] * 0.7 - 0.3, f.c[2] - ax[2] * 0.7];
          addStem(f.c, back, root, 0.032);
        }
        addLeaf([0.05, 0.75, -0.3], [0.2, 0.9, 0.3], 0.3, 0.9);
        addLeaf([0.1, -0.2, -0.3], [-0.1, 0.9, 0.3], 2.6, 0.85);
        addLeaf([0.2, -0.5, -0.35], [0.5, 0.7, 0.3], 0, 0.95);
        addLeaf([0.1, -1.4, -0.3], [-0.5, 0.6, 0.4], 3.3, 0.8);
        addLeaf([0.55, 0.9, -0.4], [0.6, 0.6, 0.2], 0.4, 0.7);
        addBud(bud.c, bud.a, bud.L);
        addLily(wilt.c, wilt.a, wilt.L, { wilt: true, n: 9000 });
        for (const f of F) addLily(f.c, f.a, f.L);
      } else if (species === 1) {
        // Species 1: Spiral Rose
        const roses = [
          { c: [0.0, 0.25, 0.15], a: [0.05, 0.25, 0.96], L: 1.15 },
          { c: [-0.65, -0.55, 0.1], a: [-0.45, 0.15, 0.88], L: 0.8 },
          { c: [0.62, -0.45, 0.05], a: [0.42, 0.2, 0.88], L: 0.75 },
        ];
        activeHotspots[0].pos = [0.0, 0.55, 0.2];
        activeHotspots[1].pos = [0.62, -0.45, 0.05];
        activeHotspots[2].pos = [-0.65, -0.55, 0.1];
        activeHotspots[3].pos = [-0.25, 0.1, 0.2];
        for (const r of roses) {
          const ax = norm(r.a);
          const back = [r.c[0] - ax[0] * 0.6, r.c[1] - ax[1] * 0.6 - 0.3, r.c[2] - ax[2] * 0.6];
          addStem(r.c, back, root, 0.035);
          addRose(r.c, r.a, r.L);
        }
        addLeaf([-0.2, -0.8, -0.3], [-0.5, 0.7, 0.3], 0.6, 0.9);
        addLeaf([0.25, -0.9, -0.3], [0.5, 0.6, 0.3], 2.5, 0.85);
      } else if (species === 2) {
        // Species 2: Fibonacci Sunflower
        const suns = [
          { c: [0.0, 0.2, 0.2], a: [0.0, 0.18, 0.98], L: 1.25 },
          { c: [0.68, -0.65, 0.05], a: [0.35, 0.15, 0.92], L: 0.75 },
        ];
        activeHotspots[0].pos = [0.0, 0.85, 0.2];
        activeHotspots[1].pos = [0.68, -0.65, 0.05];
        activeHotspots[2].pos = [-0.65, 0.15, 0.2];
        activeHotspots[3].pos = [0.55, 0.55, 0.2];
        for (const s of suns) {
          const ax = norm(s.a);
          const back = [s.c[0] - ax[0] * 0.6, s.c[1] - ax[1] * 0.6 - 0.3, s.c[2] - ax[2] * 0.6];
          addStem(s.c, back, root, 0.04);
          addSunflower(s.c, s.a, s.L);
        }
        addLeaf([-0.2, -0.7, -0.3], [-0.5, 0.6, 0.3], 0.4, 1.0);
        addLeaf([0.2, -1.0, -0.3], [0.5, 0.5, 0.3], 2.8, 0.95);
      } else if (species === 3) {
        // Species 3: Sakura / Cherry Blossom Branch
        const blossoms = [
          { c: [-0.45, 0.75, 0.1], a: [-0.3, 0.2, 0.93], L: 0.72 },
          { c: [0.45, 0.45, 0.18], a: [0.25, 0.15, 0.95], L: 0.78 },
          { c: [-0.15, -0.05, 0.22], a: [-0.1, 0.1, 0.98], L: 0.82 },
          { c: [0.55, -0.55, 0.12], a: [0.35, -0.2, 0.91], L: 0.68 },
          { c: [-0.58, -0.68, 0.08], a: [-0.4, -0.25, 0.88], L: 0.7 },
        ];
        activeHotspots[0].pos = [-0.45, 0.75, 0.1];
        activeHotspots[1].pos = [0.45, 0.45, 0.18];
        activeHotspots[2].pos = [-0.58, -0.68, 0.08];
        activeHotspots[3].pos = [0.55, -0.55, 0.12];
        for (const b of blossoms) {
          const ax = norm(b.a);
          const back = [b.c[0] - ax[0] * 0.5, b.c[1] - ax[1] * 0.5 - 0.3, b.c[2] - ax[2] * 0.5];
          addStem(b.c, back, root, 0.025);
          addSakura(b.c, b.a, b.L);
        }
        addLeaf([0.1, 0.6, -0.25], [0.4, 0.8, 0.2], 0.3, 0.75);
        addLeaf([-0.2, -0.4, -0.25], [-0.4, 0.7, 0.3], 2.4, 0.75);
      } else if (species === 4) {
        // Object 4: Faceted crystal cluster
        activeHotspots[0].pos = [-0.55, 0.9, 0.15];
        activeHotspots[1].pos = [0.62, 0.35, 0.2];
        activeHotspots[2].pos = [-0.55, -0.7, 0.2];
        activeHotspots[3].pos = [0.3, 1.15, -0.05];
        const core = mix3(C.pale, C.nectar, 0.28);
        const edge = mix3(C.pink, C.crimson, 0.5);
        const shards = [
          { c: [-0.16, -0.72, 0.02], a: [-0.07, 0.995, 0.07], L: 1.85, r: 0.26 },
          { c: [-0.5, -0.78, 0.16], a: [-0.26, 0.955, 0.14], L: 1.15, r: 0.17 },
          { c: [0.42, -0.8, 0.06], a: [0.24, 0.96, 0.12], L: 1.32, r: 0.19 },
          { c: [0.1, -0.86, 0.3], a: [0.1, 0.93, 0.35], L: 0.82, r: 0.14 },
          { c: [-0.28, -0.9, 0.3], a: [-0.14, 0.9, 0.4], L: 0.62, r: 0.12 },
        ];
        for (const s of shards) addCrystal(s.c, s.a, s.L, s.r, core, edge);
      } else if (species === 5) {
        // Object 5: Orbiting energy sphere
        activeHotspots[0].pos = [-0.85, 0.5, 0.2];
        activeHotspots[1].pos = [0.85, 0.15, 0.2];
        activeHotspots[2].pos = [-0.8, -0.5, 0.2];
        activeHotspots[3].pos = [0.35, 1.05, 0.05];
        addOrb([0, 0.02, 0.02], 1.02, mix3(C.pink, C.pale, 0.4), mix3(C.nectar, C.pale, 0.45));
      } else {
        // Object 6: Spiral galaxy disc
        activeHotspots[0].pos = [-0.9, 0.55, 0.2];
        activeHotspots[1].pos = [0.9, 0.35, 0.2];
        activeHotspots[2].pos = [-0.85, -0.45, 0.2];
        activeHotspots[3].pos = [0.55, -0.6, 0.2];
        addGalaxy([0, 0.05, 0.02], 1.15);
      }

      // The horizontal "filament" backing is a floral depth cue; abstract
      // objects get their own silhouette so skip it there.
      if (species < 4) {
        const bins = new Map<number, number[]>();
        const bh = 0.022;
        surfSamples.forEach((p, i) => {
          const k = Math.floor(p[1] / bh);
          if (!bins.has(k)) bins.set(k, []);
          bins.get(k)!.push(i);
        });
        let made = 0;
        let guard = 0;
        while (made < 6000 && guard++ < 200000) {
          const a = surfSamples[(rand() * surfSamples.length) | 0];
          const row = bins.get(Math.floor(a[1] / bh) + ((rand() * 3) | 0) - 1);
          if (!row) continue;
          const b = surfSamples[row[(rand() * row.length) | 0]];
          const dx = Math.abs(a[0] - b[0]);
          if (dx < 0.25 || dx > 1.3) continue;
          const z = Math.min(a[2], b[2]) - rnd(0.2, 0.5);
          const g = rnd(0.3, 0.9);
          const col = [g, g * 0.95, g * 0.93];
          put(CONN, [a[0], a[1], z], col, [0, 0, 0], rand(), 0);
          put(CONN, [b[0], b[1], z], col, [0, 0, 0], rand(), 0);
          made++;
        }
      }
    }
    buildScene(speciesRef.current);

    const VS = `
attribute vec3 aPos,aCol,aVec; attribute vec2 aSF;
uniform mat3 uR; uniform float uT,uF,uAsp,uPs,uAlpha,uBias,uHair;
uniform vec3 uSphC; uniform float uSphR; uniform float uFlow;
uniform float uPulse, uMorph;
varying vec4 vC;
varying float vDist;
vec3 flow(vec3 p,float t){
  return vec3(
    sin(p.y*1.9+t*0.55)+0.6*sin(p.z*3.1+p.x*1.3+t*0.37),
    sin(p.x*2.2+t*0.47+1.7)+0.6*sin(p.z*2.7-t*0.41+p.y*0.9),
    sin(p.x*2.9+p.y*1.1+t*0.43)+0.6*sin(p.y*2.5-t*0.52));
}
void main(){
  float s=aSF.x,tip=aSF.y;
  vec3 p=aPos;
  
  // Rhythm Pulsing
  p *= (1.0 + uPulse * 0.02);
  
  // Morph Effect: Collapse and Twist
  float me = sin(uMorph * 3.14159);
  p *= (1.0 - me * 0.85);
  p += me * flow(p, uT) * 0.15;
  
  p+=uFlow*0.045*flow(p,uT);
  p+=uFlow*0.012*flow(p*3.7+4.0,uT*1.9);
  float shimmer=mix(0.0008,0.0035,uFlow);
  p+=shimmer*vec3(sin(uT*2.3+s*90.0),cos(uT*2.9+s*70.0),sin(uT*1.7+s*50.0));
  vec3 hv=aVec*uHair*(0.7+0.5*sin(uT*1.4+s*40.0));
  hv+=length(aVec)*0.4*vec3(sin(uT*2.1+s*61.0),cos(uT*1.7+s*47.0),sin(uT*1.3+s*29.0));
  p+=tip*hv;
  vec3 q=uR*p;

  float mul=1.0;
  if(uSphR>0.0){
    vec3 qc=uR*uSphC;
    vec2 rel=q.xy-qc.xy;
    float d2=dot(rel,rel);
    if(d2<uSphR*uSphR){
      float dz=sqrt(uSphR*uSphR-d2);
      // Anything behind the front shell is hidden by the body.
      if(q.z<qc.z+dz-0.1){
        gl_Position=vec4(0.0,0.0,2.0,1.0);
        gl_PointSize=0.0;
        vC=vec4(0.0);
        return;
      }
      // Solid-body lighting: key light + limb darkening + rim glow + specular.
      vec3 n=normalize(q-qc);
      vec3 L=normalize(vec3(-0.42,0.58,0.7));
      float diff=max(dot(n,L),0.0);
      float ndl=diff*diff;
      float rim=pow(1.0-max(n.z,0.0),3.0);
      float spec=pow(max(dot(reflect(-L,n),vec3(0.0,0.0,1.0)),0.0),26.0);
      mul=0.16+0.42*ndl+0.3*diff+0.3*rim+0.5*spec;
    }
  }

  float w=6.0-q.z;
  gl_Position=vec4(q.x*uF/uAsp,(q.y+0.22)*uF,(-q.z*0.15-uBias)*w,w);
  gl_PointSize=uPs*6.0/w;
  vDist=length(q.xy)*0.4;
  vC=vec4(aCol*mul,uAlpha*(1.0-0.45*tip));
}`;

    const FS = `precision mediump float; varying vec4 vC; varying float vDist; void main(){ vec3 c = vC.rgb; float dist = vDist; float glow = exp(-dist * 0.5) * 0.3; c += glow * vec3(1, 0.9, 0.7); gl_FragColor = vec4(c * (1.0 + dist * 0.2), vC.a); }`;

    function sh(type: number, src: string) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
        throw new Error(gl!.getShaderInfoLog(s) || "Shader compile error");
      }
      return s;
    }

    const prog = gl.createProgram()!;
    const vs = sh(gl.VERTEX_SHADER, VS);
    const fs = sh(gl.FRAGMENT_SHADER, FS);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const loc: Record<string, number> = {};
    for (const n of ["aPos", "aCol", "aVec", "aSF"]) loc[n] = gl.getAttribLocation(prog, n);
    const U: Record<string, WebGLUniformLocation | null> = {};
    for (const n of [
      "uR",
      "uT",
      "uF",
      "uAsp",
      "uPs",
      "uAlpha",
      "uBias",
      "uHair",
      "uSphC",
      "uSphR",
      "uFlow",
      "uPulse",
      "uMorph",
    ]) {
      U[n] = gl.getUniformLocation(prog, n);
    }

    function buf(arr: number[]) {
      const b = gl!.createBuffer()!;
      gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(arr), gl!.STATIC_DRAW);
      return { b, n: arr.length / 11 };
    }

    const B = { pts: buf(PTS), hair: buf(HAIR), conn: buf(CONN) };

    function bind(o: { b: WebGLBuffer; n: number }) {
      gl!.bindBuffer(gl!.ARRAY_BUFFER, o.b);
      const S = 44;
      gl!.enableVertexAttribArray(loc.aPos);
      gl!.vertexAttribPointer(loc.aPos, 3, gl!.FLOAT, false, S, 0);
      gl!.enableVertexAttribArray(loc.aCol);
      gl!.vertexAttribPointer(loc.aCol, 3, gl!.FLOAT, false, S, 12);
      gl!.enableVertexAttribArray(loc.aVec);
      gl!.vertexAttribPointer(loc.aVec, 3, gl!.FLOAT, false, S, 24);
      gl!.enableVertexAttribArray(loc.aSF);
      gl!.vertexAttribPointer(loc.aSF, 2, gl!.FLOAT, false, S, 36);
    }

    let W = window.innerWidth;
    let H = window.innerHeight;
    let DPR = Math.min(window.devicePixelRatio || 1, 2);
    let loopReady = false;

    const resize = () => {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * DPR;
      cv.height = H * DPR;
      gl.viewport(0, 0, cv.width, cv.height);
      // With reduced motion the loop isn't running, so redraw one static frame.
      if (reduceMotion && loopReady) rafId = requestAnimationFrame(frameLoop);
    };

    window.addEventListener("resize", resize);
    resize();

    const mouse = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
    const drag = {
      active: false,
      pointerId: -1,
      lastX: 0,
      lastY: 0,
      movedPx: 0,
    };

    const isInteractiveElement = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest("button, a, input, textarea, select, [data-ui-panel]"));
    };

    const requestReducedRedraw = () => {
      if (reduceMotion && loopReady) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(frameLoop);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || isInteractiveElement(e.target)) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.movedPx = 0;
      if (didDragRef) didDragRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / W) * 2 - 1;
      const ny = (e.clientY / H) * 2 - 1;
      mouse.vx = Math.min(0.6, Math.hypot(nx - mouse.tx, ny - mouse.ty) * 3.5);
      mouse.tx = nx;
      mouse.ty = ny;

      if (drag.active && e.pointerId === drag.pointerId) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.movedPx += Math.hypot(dx, dy);
        if (drag.movedPx > 5 && didDragRef) {
          didDragRef.current = true;
        }
        const cam = cameraRef.current;
        cam.targetYaw = clamp(cam.targetYaw + (dx / Math.max(320, W)) * 2.4, -1.35, 1.35);
        cam.targetPitch = clamp(cam.targetPitch + (dy / Math.max(320, H)) * 1.5, -0.62, 0.62);
        if (reduceMotion) {
          cam.yaw = cam.targetYaw;
          cam.pitch = cam.targetPitch;
          requestReducedRedraw();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === drag.pointerId) {
        drag.active = false;
        drag.pointerId = -1;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isInteractiveElement(e.target)) return;
      const cam = cameraRef.current;
      const delta = clamp(e.deltaY, -120, 120) * -0.0014;
      cam.targetZoom = clamp(cam.targetZoom + delta, 0.78, 1.42);
      if (reduceMotion) {
        cam.zoom = cam.targetZoom;
        requestReducedRedraw();
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });

    let t = 0;
    let last = performance.now();
    let rafId = 0;

    const frameLoop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const bpmBoost = bpmRef.current > 0 ? 1 + (bpmRef.current - 90) / 180 : 1;
      if (!pausedRef.current) t += dt * Math.max(0.6, Math.min(1.8, bpmBoost));

      if (speciesRef.current !== currentSpec) {
        isMorphing = true;
        morphVal = 0;
      }

      if (isMorphing) {
        morphVal += dt * 1.2;
        if (morphVal >= 0.5 && morphVal < 0.6) {
          buildScene(speciesRef.current);
          B.pts = buf(PTS);
          B.hair = buf(HAIR);
          B.conn = buf(CONN);
          morphVal = 0.6;
        }
        if (morphVal >= 1.0) {
          isMorphing = false;
          morphVal = 0;
          currentSpec = speciesRef.current;
        }
      }

      const beatFreq = bpmRef.current / 60;
      const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * beatFreq);

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      mouse.vx *= 0.92;

      const cam = cameraRef.current;
      let focusBiasYaw = 0;
      let focusBiasPitch = 0;
      if (focusedRef.current) {
        const targetSpot = activeHotspots.find((h) => h.id === focusedRef.current);
        if (targetSpot) {
          focusBiasYaw = clamp(-targetSpot.pos[0] * 0.16, -0.18, 0.18);
          focusBiasPitch = clamp(targetSpot.pos[1] * 0.09, -0.12, 0.12);
        }
      }

      if (!reduceMotion) {
        cam.yaw += (cam.targetYaw + focusBiasYaw - cam.yaw) * 0.075;
        cam.pitch += (cam.targetPitch + focusBiasPitch - cam.pitch) * 0.075;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.085;
      }

      const ay = Math.sin(t * 0.23) * 0.085 + mouse.x * 0.2 + cam.yaw;
      const ax = Math.sin(t * 0.17 + 1) * 0.035 + mouse.y * 0.12 + cam.pitch;
      const cy = Math.cos(ay);
      const sy = Math.sin(ay);
      const cx = Math.cos(ax);
      const sx = Math.sin(ax);

      const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
      const asp = cv.width / cv.height;
      const baseF = Math.min(6 / 2.0, (6 * asp) / 1.8) * cam.zoom;

      gl.depthMask(true);
      gl.clearColor(clearRgb[0], clearRgb[1], clearRgb[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.uniformMatrix3fv(U.uR, false, R);
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uAsp, asp);
      gl.uniform1f(U.uF, baseF);
      gl.uniform1f(
        U.uPs,
        Math.max(1.6, (Math.min(cv.height, cv.width * 1.2) / 900) * 2.5 * Math.sqrt(cam.zoom))
      );
      gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55) + mouse.vx * 1.8);
      gl.uniform1f(U.uPulse, pulse);
      gl.uniform1f(U.uMorph, isMorphing ? morphVal : 0);
      gl.uniform3f(
        U.uSphC,
        sphereCull?.c[0] ?? 0,
        sphereCull?.c[1] ?? 0,
        sphereCull?.c[2] ?? 0
      );
      gl.uniform1f(U.uSphR, sphereCull?.r ?? 0);
      gl.uniform1f(U.uFlow, speciesIndex !== undefined && speciesIndex >= 4 ? 0 : 1);

      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.uniform1f(U.uAlpha, 1);
      gl.uniform1f(U.uBias, 0);
      bind(B.pts);
      gl.drawArrays(gl.POINTS, 0, B.pts.n);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(U.uAlpha, 0.2);
      bind(B.conn);
      gl.drawArrays(gl.LINES, 0, B.conn.n);
      gl.uniform1f(U.uAlpha, 0.7);
      gl.uniform1f(U.uBias, 0.004);
      bind(B.hair);
      gl.drawArrays(gl.LINES, 0, B.hair.n);

      // Project 3D flower hotspots to 2D screen coordinates + set edge-avoidance flags
      const refs = hotspotRefsRef.current?.current;
      if (refs) {
        for (const h of activeHotspots) {
          const el = refs[h.id];
          if (!el) continue;
          const [px, py, pz] = h.pos;
          const qx = R[0] * px + R[3] * py + R[6] * pz;
          const qy = R[1] * px + R[4] * py + R[7] * pz;
          const qz = R[2] * px + R[5] * py + R[8] * pz;
          const w = 6.0 - qz;
          const ndcX = (qx * baseF) / asp / w;
          const ndcY = ((qy + 0.22) * baseF) / w;
          const scrX = clamp((ndcX * 0.5 + 0.5) * W, 36, W - 36);
          const scrY = clamp((-ndcY * 0.5 + 0.5) * H, 76, H - 76);
          el.style.transform = `translate3d(${scrX.toFixed(1)}px, ${scrY.toFixed(1)}px, 0)`;
          const sideX = scrX > W * 0.55 ? "left" : "right";
          const sideY = scrY > H * 0.55 ? "top" : "bottom";
          if (el.dataset.sideX !== sideX) el.dataset.sideX = sideX;
          if (el.dataset.sideY !== sideY) el.dataset.sideY = sideY;
        }
      }

      if (!reduceMotion) rafId = requestAnimationFrame(frameLoop);
    };

    rafId = requestAnimationFrame(frameLoop);
    loopReady = true;

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("wheel", onWheel);
      // Release GPU resources so switching species doesn't leak memory.
      gl.deleteBuffer(B.pts.b);
      gl.deleteBuffer(B.hair.b);
      gl.deleteBuffer(B.conn.b);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [speciesIndex, paletteIndex, didDragRef, onThemeChange]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full block pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}

import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Audio } from "@remotion/media";
import { IncomeCoverV4 } from "./IncomeCoverV4";

// ---------------------------------------------------------------------------
// 济宁各县市区人均可支配收入 2020–2025 · 科技感数据视频
// 封面 = 用户提供的海报图 (public/cover_income.jpg)
// 数据：全体居民人均可支配收入（元）。来源：《济宁统计年鉴》表10-1 +
// 各县市区统计公报。曲阜/汶上/梁山 2025 年未公布（null），赛跑中停在
// 2024 年数值并在画面上注明。口径：兖州、任城不含高新区托管街道。
// ---------------------------------------------------------------------------

const W = 720;
const H = 1280;
const FONT = "'Noto Sans CJK SC', 'Noto Sans SC', sans-serif";

const YEARS = [2020, 2021, 2022, 2023, 2024, 2025];
const COUNTIES = [
  "任城区",
  "兖州区",
  "邹城市",
  "曲阜市",
  "微山县",
  "金乡县",
  "汶上县",
  "梁山县",
  "嘉祥县",
  "鱼台县",
  "泗水县",
];

// null = 2025 年尚未公布
const DATA: Record<number, Record<string, number | null>> = {
  2020: { 任城区: 39657, 兖州区: 35981, 邹城市: 31857, 曲阜市: 27670, 微山县: 26607, 金乡县: 26443, 汶上县: 24586, 梁山县: 23698, 嘉祥县: 23541, 鱼台县: 23163, 泗水县: 20332 },
  2021: { 任城区: 43147, 兖州区: 39183, 邹城市: 34638, 曲阜市: 30188, 微山县: 29108, 金乡县: 28955, 汶上县: 26848, 梁山县: 25997, 嘉祥县: 25669, 鱼台县: 25433, 泗水县: 22345 },
  2022: { 任城区: 44862, 兖州区: 41104, 邹城市: 36565, 曲阜市: 31936, 微山县: 30822, 金乡县: 30747, 汶上县: 28432, 梁山县: 27498, 嘉祥县: 27203, 鱼台县: 27251, 泗水县: 23848 },
  2023: { 任城区: 47698, 兖州区: 43773, 邹城市: 38882, 曲阜市: 34127, 微山县: 32921, 金乡县: 32818, 汶上县: 30369, 梁山县: 29411, 嘉祥县: 29190, 鱼台县: 29375, 泗水县: 25731 },
  2024: { 任城区: 50362, 兖州区: 46204, 邹城市: 41110, 曲阜市: 36018, 微山县: 35018, 金乡县: 34740, 汶上县: 32205, 梁山县: 31104, 嘉祥县: 30932, 鱼台县: 31162, 泗水县: 27132 },
  2025: { 任城区: 52807, 兖州区: 48641, 邹城市: 42864, 曲阜市: null, 微山县: 36830, 金乡县: 36508, 汶上县: null, 梁山县: null, 嘉祥县: 32431, 鱼台县: 32596, 泗水县: 28279 },
};

const MISSING_2025 = ["曲阜市", "汶上县", "梁山县"];
const MAX_VALUE = 55000;
const fmt = (v: number) => Math.round(v).toLocaleString("en-US");

const COVER_FRAMES = 105; // 3.5s poster cover
const HOLD_FRAMES = 60; // hold 2020 for 2s
const SEG_FRAMES = 120; // 4s per year step
const RACE_FRAMES = HOLD_FRAMES + SEG_FRAMES * (YEARS.length - 1); // 660
const END_FRAMES = 165; // 5.5s ranking list
export const INCOME_V4_FRAMES = COVER_FRAMES + RACE_FRAMES + END_FRAMES; // 930 = 31s

const BASE_Y = 1060;
const MAX_TOWER_H = 620;
const TW = 46;
const PITCH = 62;
const LEFT = 27;
const FLOOR_TOP = 1060;
const FLOOR_H = 160;

const CYAN = "#22D3EE";
const GOLD = "#FBBF24";
const AMBER = "#F59E0B";
const WHITE = "#E8F4FF";
const MUTED = "#8FB0D0";
const SOURCE_LINE = "数据来源：济宁统计年鉴 · 各县市区统计公报（济宁市统计局）";

const NEON: Record<string, string> = {
  任城区: "#E8A33D",
  兖州区: "#2F7FD0",
  邹城市: "#2B6CB0",
  曲阜市: "#2E9E8F",
  微山县: "#3A9AD9",
  金乡县: "#5B84C4",
  汶上县: "#4AA3C7",
  梁山县: "#3FA08A",
  嘉祥县: "#4A7FC1",
  鱼台县: "#C8433C",
  泗水县: "#6AA9DC",
};

const LANDMARKS: Record<string, string> = {
  曲阜市: "孔子",
  微山县: "微山湖",
  梁山县: "水浒",
  邹城市: "孟子",
  兖州区: "九州通衢",
};

/* ---------- deterministic pseudo-random ---------- */

const hashStr = (s: string): number => {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

const mulberry = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

const towerWindows = (seed: number): string => {
  const rnd = mulberry(seed);
  let rects = "";
  for (let c = 0; c < 3; c++) {
    if (rnd() < 0.62) {
      const warm = rnd() < 0.18;
      const op = (0.55 + rnd() * 0.45).toFixed(2);
      rects += `<rect x="${5 + c * 14}" y="7" width="8" height="10" fill="${
        warm ? "#FDE68A" : "#7DD3FC"
      }" fill-opacity="${op}"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="24">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

/* ---------- background / floor / HUD ---------- */

type Particle = { x: number; y0: number; size: number; speed: number; phase: number };
const PARTICLES: Particle[] = (() => {
  const rnd = mulberry(20261122);
  return Array.from({ length: 36 }, () => ({
    x: rnd() * W,
    y0: rnd() * H,
    size: 1 + rnd() * 2.2,
    speed: 0.25 + rnd() * 0.5,
    phase: rnd() * Math.PI * 2,
  }));
})();

const TechBg: React.FC = () => {
  const frame = useCurrentFrame();
  const clouds = [
    { x: 60, y: 150, w: 260, s: 0.05 },
    { x: 430, y: 90, w: 320, s: 0.035 },
    { x: 240, y: 300, w: 200, s: 0.06 },
    { x: 560, y: 380, w: 240, s: 0.045 },
    { x: 40, y: 520, w: 180, s: 0.03 },
  ];
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #1D63B8 0%, #3E8BD8 30%, #8FC3F0 58%, #D9EAFB 82%, #FDEBC8 100%)",
        fontFamily: FONT,
        overflow: "hidden",
      }}
    >
      {/* sun glow near the horizon */}
      <div
        style={{
          position: "absolute",
          left: 330,
          top: 760,
          width: 560,
          height: 560,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,214,130,0.55) 0%, rgba(255,214,130,0) 62%)",
        }}
      />
      {/* drifting soft clouds */}
      {clouds.map((c, i) => {
        const dx = ((frame * c.s * 10 + c.x) % (W + 340)) - 170;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: dx,
              top: c.y,
              width: c.w,
              height: c.w * 0.32,
              borderRadius: "50%",
              backgroundColor: "rgba(255,255,255,0.5)",
              filter: "blur(16px)",
            }}
          />
        );
      })}
      {/* gold rising arrow across the sky, echoing the poster */}
      <svg
        width={W}
        height={700}
        viewBox={`0 0 ${W} 700`}
        style={{ position: "absolute", left: 0, top: 300, opacity: 0.5 }}
      >
        <path
          d="M -20 640 C 200 560, 380 430, 560 240 L 640 130"
          fill="none"
          stroke="#F2B33D"
          strokeWidth={10}
          strokeLinecap="round"
        />
        <path d="M 596 118 L 668 108 L 640 176 Z" fill="#F2B33D" />
      </svg>
    </AbsoluteFill>
  );
};

const FloorGrid: React.FC = () => {
  const ys = [0, 16, 38, 66, 100, 140, 160];
  const bottoms = [-180, -60, 60, 180, 300, 360, 420, 540, 660, 780, 900];
  return (
    <svg
      width={W}
      height={FLOOR_H}
      viewBox={`0 0 ${W} ${FLOOR_H}`}
      style={{ position: "absolute", left: 0, top: FLOOR_TOP }}
    >
      {ys.map((y) => (
        <line key={y} x1={0} y1={y} x2={W} y2={y} stroke="rgba(150,200,255,0.28)" strokeWidth={1} />
      ))}
      {bottoms.map((bx) => (
        <line key={bx} x1={360} y1={-60} x2={bx} y2={FLOOR_H} stroke="rgba(150,200,255,0.14)" strokeWidth={1} />
      ))}
    </svg>
  );
};

const HudFrame: React.FC = () => {
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 26,
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
        }}
      >
        <div style={{ width: 90, height: 1, backgroundColor: "rgba(255,255,255,0.85)" }} />
        <div
          style={{
            fontFamily: FONT,
            fontSize: 21,
            letterSpacing: 8,
            color: "#FFFFFF",
            textShadow: "0 1px 6px rgba(18,50,94,0.45)",
          }}
        >
          孔孟之乡 · 运河之都
        </div>
        <div style={{ width: 90, height: 1, backgroundColor: "rgba(255,255,255,0.85)" }} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 20,
          right: 26,
          width: 34,
          height: 34,
          borderRadius: 5,
          backgroundColor: "#C0392B",
          color: "#FFF",
          fontFamily: FONT,
          fontSize: 15,
          fontWeight: 700,
          lineHeight: "17px",
          textAlign: "center",
          paddingTop: 1,
          boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
        }}
      >
        山
        <br />
        东
      </div>
    </>
  );
};

const Footer: React.FC<{ light?: boolean }> = ({ light }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 1252,
      textAlign: "center",
      fontFamily: FONT,
      fontSize: 16,
      color: light ? "rgba(190,215,245,0.55)" : "rgba(18,50,94,0.6)",
    }}
  >
    {SOURCE_LINE}
  </div>
);

/** Polished dark floor: deep navy slab with a bright horizon edge. */
const FloorOverlay: React.FC = () => (
  <>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: BASE_Y,
        height: H - BASE_Y,
        background:
          "linear-gradient(180deg, #10264A 0%, #0A1A36 45%, #050D20 100%)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: BASE_Y - 1,
        height: 2,
        backgroundColor: "rgba(255,255,255,0.75)",
        boxShadow: "0 0 14px 3px rgba(160,210,255,0.55)",
      }}
    />
  </>
);

/* ---------- skyline ---------- */

const TAG_H = 38;
const TAG_GAP = 8;

type SkyRow = {
  name: string;
  value: number;
  rankFloat: number;
  rank: number;
  missing: boolean; // 2025 not published: frozen at 2024 value
};

/** Effective value of a county in a year: null (unpublished) falls back to
 * the previous year's value so the tower simply stops growing. */
function effValue(year: number, name: string): number {
  const v = DATA[year][name];
  if (v !== null && v !== undefined) return v;
  return effValue(year - 1, name);
}

function computeLabelTops(rows: SkyRow[]): Record<string, number> {
  const bySlot = [...rows].sort((a, b) => a.rankFloat - b.rankFloat);
  const tops: Record<string, number> = {};
  const placed: { slot: number; top: number }[] = [];
  for (const r of bySlot) {
    const top = BASE_Y - Math.max(6, (r.value / MAX_VALUE) * MAX_TOWER_H);
    const ideal = top - 46;
    let t = ideal;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const p of placed) {
        if ((r.rankFloat - p.slot) * PITCH >= 126) continue;
        if (Math.abs(t - p.top) < TAG_H + TAG_GAP) {
          const up = p.top - TAG_H - TAG_GAP;
          t = up >= 150 ? up : p.top + TAG_H + TAG_GAP;
          moved = true;
        }
      }
      if (!moved) break;
    }
    tops[r.name] = t;
    placed.push({ slot: r.rankFloat, top: t });
  }
  return tops;
}

const NAME_ROW_STEP = 52;

function computeNameOffsets(rows: SkyRow[]): Record<string, number> {
  const bySlot = [...rows].sort((a, b) => a.rankFloat - b.rankFloat);
  const offsets: Record<string, number> = {};
  const placed: { slot: number; offset: number }[] = [];
  for (const r of bySlot) {
    let off = 0;
    for (let iter = 0; iter < 2; iter++) {
      let clash = false;
      for (const p of placed) {
        if (p.offset !== off) continue;
        if (Math.abs(r.rankFloat - p.slot) * PITCH < 58) {
          clash = true;
          break;
        }
      }
      if (!clash) break;
      off = NAME_ROW_STEP;
    }
    offsets[r.name] = off;
    placed.push({ slot: r.rankFloat, offset: off });
  }
  return offsets;
}

function skyState(yearFloat: number): { rows: SkyRow[]; year: number } {
  const clamped = Math.min(Math.max(yearFloat, YEARS[0]), YEARS[YEARS.length - 1]);
  const seg = Math.min(Math.floor(clamped - YEARS[0]), YEARS.length - 2);
  const y0 = YEARS[seg];
  const y1 = YEARS[seg + 1];
  const p = clamped - y0;

  const rankAt = (year: number): Record<string, number> => {
    const sorted = [...COUNTIES].sort((a, b) => effValue(year, b) - effValue(year, a));
    const r: Record<string, number> = {};
    sorted.forEach((name, i) => {
      r[name] = i;
    });
    return r;
  };

  const r0 = rankAt(y0);
  const r1 = rankAt(y1);
  const q = Math.min(Math.max((p - 0.2) / 0.4, 0), 1);
  const e = q * q * (3 - 2 * q);

  const rows: SkyRow[] = COUNTIES.map((name) => {
    const v0 = effValue(y0, name);
    const v1 = effValue(y1, name);
    return {
      name,
      value: v0 + (v1 - v0) * p,
      rankFloat: r0[name] + (r1[name] - r0[name]) * e,
      rank: 0,
      missing: DATA[y1][name] === null && clamped > y0,
    };
  });
  [...rows]
    .sort((a, b) => b.value - a.value)
    .forEach((r, i) => {
      r.rank = i + 1;
    });
  return { rows, year: Math.round(clamped) };
}

const Tower: React.FC<{
  row: SkyRow;
  showLabel: boolean;
  labelTop: number;
  nameOffset?: number;
}> = ({ row, showLabel, labelTop, nameOffset = 0 }) => {
  const color = NEON[row.name] ?? CYAN;
  const frame = useCurrentFrame();
  const isLeader = row.rank === 1;
  const height = Math.max(6, (row.value / MAX_VALUE) * MAX_TOWER_H);
  const top = BASE_Y - height;
  const centerX = LEFT + row.rankFloat * PITCH + TW / 2;
  const landmark = LANDMARKS[row.name];
  const labelLeft = Math.min(Math.max(centerX - 52, 6), W - 110);
  const dim = row.missing ? 0.55 : 1;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: centerX - 34,
          top: BASE_Y - 4,
          width: 68,
          height: 14,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${color}55 0%, transparent 70%)`,
          opacity: dim,
        }}
      />
      {/* floor reflection: flipped, shortened, faded copy of the tower */}
      <div
        style={{
          position: "absolute",
          left: LEFT + row.rankFloat * PITCH,
          top: BASE_Y + 2,
          width: TW,
          height: Math.min(height * 0.42, 130),
          background: `linear-gradient(0deg, ${color} 0%, color-mix(in srgb, ${color} 55%, #7FB2E5) 55%, transparent 100%)`,
          opacity: 0.34 * dim,
          filter: "blur(1.5px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: LEFT + row.rankFloat * PITCH,
          top,
          width: TW,
          height,
          background: `linear-gradient(180deg, color-mix(in srgb, ${color} 78%, #FFFFFF) 0%, ${color} 34%, color-mix(in srgb, ${color} 62%, #0B2447) 100%)`,
          boxShadow:
            "inset 0 22px 26px rgba(255,255,255,0.30), inset 0 -14px 22px rgba(4,12,28,0.35), inset 2px 0 3px rgba(255,255,255,0.4), inset -2px 0 4px rgba(4,12,28,0.3), 0 10px 24px rgba(5,13,32,0.45)",
          overflow: "hidden",
          opacity: dim,
          borderRadius: "3px 3px 0 0",
        }}
      >
        {/* travelling specular band */}
        <div
          style={{
            position: "absolute",
            top: -10,
            bottom: -10,
            left: `${34 + 16 * Math.sin(frame * 0.025 + row.rankFloat * 0.9)}%`,
            width: 15,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0) 100%)",
            transform: "skewX(-10deg)",
            filter: "blur(1.5px)",
          }}
        />
        {/* vertical sheen */}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 5,
            width: 9,
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.4), rgba(255,255,255,0.06))",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.95), rgba(255,255,255,0.55))",
          }}
        />
        {showLabel && (
          <div
            style={{
              position: "absolute",
              left: TW / 2 - 10,
              top: 7,
              width: 20,
              height: 20,
              borderRadius: "50%",
              backgroundColor: isLeader ? "#B45309" : "rgba(255,255,255,0.92)",
              textAlign: "center",
              fontFamily: FONT,
              fontSize: 13,
              fontWeight: 800,
              lineHeight: "20px",
              color: isLeader ? "#FFF" : "#12325E",
            }}
          >
            {row.rank}
          </div>
        )}
      </div>
      {showLabel && (
        <div
          style={{
            position: "absolute",
            left: labelLeft,
            top: labelTop,
            width: 104,
            padding: "5px 2px 6px",
            textAlign: "center",
            background: "linear-gradient(180deg, #FFFFFF 0%, #DCEEFF 100%)",
            border: `1px solid ${isLeader ? "#E8A33D" : "rgba(255,255,255,0.95)"}`,
            borderRadius: 8,
            boxShadow:
              "0 5px 14px rgba(5,13,32,0.35), inset 0 1px 0 rgba(255,255,255,1)",
            opacity: dim,
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontSize: 19,
              fontWeight: 800,
              color: isLeader ? "#B45309" : "#12325E",
              whiteSpace: "nowrap",
              lineHeight: 1.3,
            }}
          >
            {row.missing ? "待公布" : fmt(row.value)}
          </div>
        </div>
      )}
      {showLabel && (
        <div
          style={{
            position: "absolute",
            left: centerX - 31,
            top: BASE_Y + 12 + nameOffset,
            width: 62,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 19,
            fontWeight: 800,
            color: "#EAF3FF",
            whiteSpace: "nowrap",
            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            opacity: dim,
          }}
        >
          {row.name}
        </div>
      )}
      {showLabel && landmark && (
        <div
          style={{
            position: "absolute",
            left: centerX - 40,
            top: BASE_Y + 38 + nameOffset,
            width: 80,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 14,
            color: "rgba(190,215,245,0.66)",
            whiteSpace: "nowrap",
            textShadow: "0 1px 3px rgba(0,0,0,0.7)",
            opacity: dim,
          }}
        >
          · {landmark} ·
        </div>
      )}
    </>
  );
};

const Timeline: React.FC<{ yearFloat: number }> = ({ yearFloat }) => {
  const progress = (yearFloat - YEARS[0]) / (YEARS[YEARS.length - 1] - YEARS[0]);
  const year = Math.round(yearFloat);
  return (
    <>
      {YEARS.map((y, i) => {
        const x = 60 + i * (600 / (YEARS.length - 1));
        const active = y <= year;
        const isCurrent = y === year;
        return (
          <React.Fragment key={y}>
            <div
              style={{
                position: "absolute",
                left: x - 26,
                top: 1198,
                width: 52,
                textAlign: "center",
                fontFamily: FONT,
                fontSize: 17,
                fontWeight: isCurrent ? 800 : 400,
                color: isCurrent ? "#F2B33D" : "rgba(190,215,245,0.5)",
              }}
            >
              {y}
            </div>
            <div
              style={{
                position: "absolute",
                left: x - (isCurrent ? 7 : 5),
                top: 1222 - (isCurrent ? 2 : 0),
                width: isCurrent ? 14 : 10,
                height: isCurrent ? 14 : 10,
                borderRadius: "50%",
                backgroundColor: active ? "#F2B33D" : "rgba(255,255,255,0.25)",
                boxShadow: isCurrent ? "0 0 10px 2px rgba(242,179,61,0.7)" : "none",
              }}
            />
          </React.Fragment>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 1226,
          left: 60,
          width: 600,
          height: 3,
          backgroundColor: "rgba(255,255,255,0.16)",
          borderRadius: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1226,
          left: 60,
          width: 600 * progress,
          height: 3,
          backgroundColor: "#F2B33D",
          borderRadius: 2,
          boxShadow: "0 0 8px 1px rgba(242,179,61,0.6)",
        }}
      />
    </>
  );
};

/* ---------- cover: user's poster ---------- */

const CoverCard: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, COVER_FRAMES], [0.667, 0.69], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fade = interpolate(frame, [COVER_FRAMES - 14, COVER_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#050D20", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1440,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
        }}
      >
        <IncomeCoverV4 />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#030614",
          opacity: fade,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------- skyline race ---------- */

/** Faint horizontal gridlines at round values, with axis labels. */
const GridLines: React.FC = () => (
  <>
    {[10000, 20000, 30000, 40000, 50000].map((v) => {
      const y = BASE_Y - (v / MAX_VALUE) * MAX_TOWER_H;
      return (
        <React.Fragment key={v}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: y,
              height: 1,
              backgroundColor: "rgba(255,255,255,0.4)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 10,
              top: y - 20,
              fontFamily: FONT,
              fontSize: 14,
              color: "rgba(18,50,94,0.55)",
            }}
          >
            {v / 10000}万
          </div>
        </React.Fragment>
      );
    })}
  </>
);

const Skyline: React.FC<{ raceFrame: number }> = ({ raceFrame }) => {
  const yearFloat = YEARS[0] + Math.max(0, raceFrame - HOLD_FRAMES) / SEG_FRAMES;
  const { rows, year } = skyState(yearFloat);
  const labelTops = computeLabelTops(rows);
  const nameOffsets = computeNameOffsets(rows);
  const fadeIn = interpolate(raceFrame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 任城区 crosses 50,000 during 2023→2024 (p ≈ 0.864).
  const callout1 = interpolate(yearFloat, [2023.86, 2023.95, 2024.45, 2024.6], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rencheng = rows.find((r) => r.name === "任城区");
  const rcX = rencheng ? LEFT + rencheng.rankFloat * PITCH + TW / 2 : 0;
  const callout1Top = (rencheng ? labelTops["任城区"] : 400) - 52;

  // 鱼台县: fastest six-year growth, highlighted in the final segment.
  const callout2 = interpolate(yearFloat, [2024.3, 2024.5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // 鱼台县: fastest six-year growth, banner in the final segment.

  // Note for the three counties whose 2025 figures are unpublished.
  const noteOpacity = interpolate(yearFloat, [2024.5, 2024.7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TechBg />
      <HudFrame />
      <GridLines />
      {/* giant watermark year behind the towers */}
      <div
        style={{
          position: "absolute",
          top: 210,
          right: -10,
          fontFamily: FONT,
          fontSize: 300,
          fontWeight: 800,
          color: "rgba(18,50,94,0.05)",
          lineHeight: 1,
        }}
      >
        {year}
      </div>
      <FloorOverlay />
      <FloorGrid />

      <div
        style={{
          position: "absolute",
          top: 40,
          left: 28,
          fontFamily: FONT,
          fontSize: 40,
          fontWeight: 800,
          color: "#FFFFFF",
          textShadow: "0 2px 10px rgba(10,40,90,0.55)",
        }}
      >
        各县市区人均可支配收入
      </div>
      <div
        style={{
          position: "absolute",
          top: 92,
          left: 28,
          fontFamily: FONT,
          fontSize: 16,
          letterSpacing: 5,
          color: "rgba(255,255,255,0.78)",
        }}
      >
        JINING · DISPOSABLE INCOME
      </div>
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 28,
          fontFamily: FONT,
          fontSize: 68,
          fontWeight: 800,
          color: "#FFFFFF",
          lineHeight: 1,
          textShadow: "0 2px 12px rgba(10,40,90,0.55)",
        }}
      >
        {year}
        <span style={{ fontSize: 32 }}>年</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 116,
          right: 28,
          fontFamily: FONT,
          fontSize: 17,
          color: "#FFE9C4",
          opacity: noteOpacity,
          textAlign: "right",
          textShadow: "0 1px 4px rgba(10,40,90,0.5)",
        }}
      >
        曲阜 · 汶上 · 梁山 2025年数据待公布
      </div>
      <div
        style={{
          position: "absolute",
          top: 128,
          left: 28,
          width: 664,
          height: 1,
          backgroundColor: "rgba(255,255,255,0.55)",
        }}
      />

      <div style={{ opacity: fadeIn }}>
        {rows.map((r) => (
          <Tower
            key={r.name}
            row={r}
            showLabel
            labelTop={labelTops[r.name]}
            nameOffset={nameOffsets[r.name]}
          />
        ))}
      </div>

      {callout1 > 0 && (
        <div
          style={{
            position: "absolute",
            left: Math.min(Math.max(rcX - 82, 8), W - 172),
            top: callout1Top,
            width: 164,
            padding: "7px 4px",
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 21,
            fontWeight: 800,
            color: "#7C2D12",
            backgroundColor: "#F6C453",
            border: "1px solid #D97706",
            borderRadius: 6,
            boxShadow: "0 4px 14px rgba(180,83,9,0.45)",
            opacity: callout1,
            whiteSpace: "nowrap",
          }}
        >
          ◆ 首个破 5 万
        </div>
      )}

      {callout2 > 0 && (
        <div
          style={{
            position: "absolute",
            left: (W - 360) / 2,
            top: 152,
            width: 360,
            padding: "9px 4px",
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 24,
            fontWeight: 800,
            color: "#C8433C",
            backgroundColor: "rgba(255,255,255,0.95)",
            border: "1px solid #C8433C",
            borderRadius: 8,
            boxShadow: "0 4px 14px rgba(200,67,60,0.35)",
            opacity: callout2,
            whiteSpace: "nowrap",
          }}
        >
          ◆ 鱼台县六年涨幅第一 +40.7%
        </div>
      )}

      <Timeline yearFloat={yearFloat} />
      <Footer light />
    </AbsoluteFill>
  );
};

/* ---------- end card: 2025 ranking list ---------- */

const RANK_2025: { name: string; value: number; growth: string; hot?: boolean }[] = [
  { name: "任城区", value: 52807, growth: "+33.2%" },
  { name: "兖州区", value: 48641, growth: "+35.2%" },
  { name: "邹城市", value: 42864, growth: "+34.5%" },
  { name: "微山县", value: 36830, growth: "+38.4%" },
  { name: "金乡县", value: 36508, growth: "+38.1%" },
  { name: "鱼台县", value: 32596, growth: "+40.7%", hot: true },
  { name: "嘉祥县", value: 32431, growth: "+37.8%" },
  { name: "泗水县", value: 28279, growth: "+39.1%" },
];

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - COVER_FRAMES - RACE_FRAMES;
  const opacity = interpolate(local, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill>
      <TechBg />
      <HudFrame />
      <div style={{ opacity, position: "absolute", inset: 0 }}>
        <div
          style={{
            position: "absolute",
            top: 64,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 44,
            fontWeight: 800,
            color: "#0F2F5C",
            textShadow: "0 1px 0 rgba(255,255,255,0.65)",
          }}
        >
          2025年收入榜
        </div>
        <div
          style={{
            position: "absolute",
            top: 128,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 30,
            fontWeight: 800,
            color: "#B45309",
            textShadow: "0 1px 0 rgba(255,255,255,0.6)",
          }}
        >
          任城区 52,807 元 · 济宁唯一破 5 万
        </div>
        <div
          style={{
            position: "absolute",
            top: 172,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 22,
            color: "rgba(18,50,94,0.68)",
          }}
        >
          第一名是最后一名的 1.9 倍 · 六年全部上涨
        </div>

        {RANK_2025.map((r, i) => {
          const top = 226 + i * 84;
          const rowIn = interpolate(local, [10 + i * 5, 22 + i * 5], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={r.name}
              style={{
                position: "absolute",
                left: 56,
                right: 56,
                top,
                height: 68,
                display: "flex",
                alignItems: "center",
                backgroundColor: r.hot ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.78)",
                border: `1px solid ${r.hot ? "#C8433C" : i === 0 ? "#E8A33D" : "rgba(18,50,94,0.16)"}`,
                borderRadius: 10,
                padding: "0 22px",
                opacity: rowIn,
                transform: `translateY(${(1 - rowIn) * 14}px)`,
                fontFamily: FONT,
                overflow: "hidden",
                boxShadow: "0 3px 10px rgba(11,36,71,0.12)",
              }}
            >
              {/* relative-value bar */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${(r.value / 52807) * 100}%`,
                  background:
                    i === 0
                      ? "linear-gradient(90deg, rgba(232,163,61,0.28), rgba(232,163,61,0.04))"
                      : "linear-gradient(90deg, rgba(47,127,208,0.20), rgba(47,127,208,0.03))",
                }}
              />
              <div
                style={{
                  width: 44,
                  fontSize: 30,
                  fontWeight: 800,
                  color: i === 0 ? "#B45309" : "#2F7FD0",
                }}
              >
                {i + 1}
              </div>
              <div style={{ width: 130, fontSize: 30, fontWeight: 800, color: "#12325E" }}>
                {r.name}
              </div>
              <div
                style={{
                  flex: 1,
                  textAlign: "right",
                  fontSize: 32,
                  fontWeight: 800,
                  color: i === 0 ? "#B45309" : "#12325E",
                }}
              >
                {fmt(r.value)}
                <span style={{ fontSize: 20, color: "rgba(18,50,94,0.5)" }}> 元</span>
              </div>
              <div
                style={{
                  width: 128,
                  textAlign: "right",
                  fontSize: 21,
                  color: r.hot ? "#C8433C" : "rgba(18,50,94,0.55)",
                  fontWeight: r.hot ? 800 : 400,
                }}
              >
                六年 {r.growth}
              </div>
            </div>
          );
        })}

        {/* city average reference strip */}
        <div
          style={{
            position: "absolute",
            left: 56,
            right: 56,
            top: 226 + 8 * 84 + 12,
            height: 54,
            display: "flex",
            alignItems: "center",
            borderTop: "1px dashed rgba(18,50,94,0.4)",
            borderBottom: "1px dashed rgba(18,50,94,0.4)",
            padding: "0 22px",
            fontFamily: FONT,
          }}
        >
          <div style={{ width: 174, fontSize: 24, color: "rgba(18,50,94,0.65)" }}>全市平均</div>
          <div style={{ flex: 1, textAlign: "right", fontSize: 26, fontWeight: 700, color: "#12325E" }}>
            39,778<span style={{ fontSize: 19, color: "rgba(18,50,94,0.5)" }}> 元</span>
          </div>
          <div style={{ width: 128, textAlign: "right", fontSize: 20, color: "rgba(18,50,94,0.55)" }}>
            六年 +35.9%
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            top: 226 + 8 * 84 + 88,
            left: 56,
            right: 56,
            fontFamily: FONT,
            fontSize: 20,
            lineHeight: 1.65,
            color: "rgba(18,50,94,0.7)",
          }}
        >
          曲阜市 · 汶上县 · 梁山县：2025年数据尚未公布，公布后补齐。
          <br />
          口径：兖州区、任城区数据不含济宁高新区托管街道（兖州王因、黄屯；任城接庄、柳行等）。
        </div>
      </div>
      <Footer />
    </AbsoluteFill>
  );
};

/* ---------- root ---------- */

export const IncomeRaceV4: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <Audio src={staticFile("bgm.mp3")} volume={0.5} />
      {frame < COVER_FRAMES ? (
        <CoverCard />
      ) : frame < COVER_FRAMES + RACE_FRAMES ? (
        <Skyline raceFrame={frame - COVER_FRAMES} />
      ) : (
        <EndCard />
      )}
    </>
  );
};

import React from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { COUNTIES, DATA, MAX_VALUE, YEARS, fmtValue } from "./data";

// ---------------------------------------------------------------------------
// 济宁人均GDP · 未来之城 v2 — tech theme, skyline of glowing towers.
// NOT a bar chart: towers have lit windows, neon edges, glow, a perspective
// grid floor, and holographic tags. Data: src/data.ts (never edited).
// ---------------------------------------------------------------------------

const W = 720;
const H = 1280;
const FONT = "'Noto Sans CJK SC', 'Noto Sans SC', sans-serif";

const HOOK_FRAMES = 90; // 3s
const HOLD_FRAMES = 90; // hold 2020 for 3s
const SEG_FRAMES = 150; // 5s per year step
const RACE_FRAMES = HOLD_FRAMES + SEG_FRAMES * (YEARS.length - 1) + 30; // 720
const END_FRAMES = 90; // 3s
export const TOTAL_FRAMES = HOOK_FRAMES + RACE_FRAMES + END_FRAMES; // 900 = 30s

// Skyline geometry
const BASE_Y = 1060; // tower baseline (top edge of the grid floor)
const MAX_TOWER_H = 620;
const TW = 46; // tower width
const PITCH = 62; // slot pitch (tower + gap)
const LEFT = 27; // first slot x
const FLOOR_TOP = 1060;
const FLOOR_H = 160;

const CYAN = "#22D3EE";
const GOLD = "#FBBF24";
const AMBER = "#F59E0B";
const WHITE = "#E8F4FF";
const MUTED = "#8FB0D0";
const SOURCE_LINE = "数据来源：济宁统计年鉴（济宁市统计局）";

// Neon accent per county (leader 兖州区 is always gold).
const NEON: Record<string, string> = {
  兖州区: GOLD,
  邹城市: "#22D3EE",
  微山县: "#38BDF8",
  曲阜市: "#34D399",
  任城区: "#A78BFA",
  鱼台县: "#2DD4BF",
  金乡县: "#F472B6",
  嘉祥县: "#60A5FA",
  汶上县: "#F87171",
  泗水县: "#C084FC",
  梁山县: "#4ADE80",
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

/** Lit-window pattern for one tower: 46x24 tile, 3 windows per row. */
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

/* ---------- shared chrome: background, particles, grid floor, HUD ---------- */

type Particle = { x: number; y0: number; size: number; speed: number; phase: number };
const PARTICLES: Particle[] = (() => {
  const rnd = mulberry(20261118);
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
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #030614 0%, #050B1E 45%, #071022 75%, #0A1428 100%)",
        fontFamily: FONT,
        overflow: "hidden",
      }}
    >
      {/* soft horizon glow */}
      <div
        style={{
          position: "absolute",
          left: -160,
          top: 880,
          width: 1040,
          height: 420,
          background:
            "radial-gradient(ellipse at center, rgba(34,211,238,0.14) 0%, rgba(34,211,238,0) 65%)",
        }}
      />
      {/* particles */}
      {PARTICLES.map((p, i) => {
        const y = (((p.y0 - frame * p.speed) % H) + H) % H;
        const op = 0.1 + 0.3 * (0.5 + 0.5 * Math.sin(frame * 0.04 + p.phase));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: y,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: "#7DD3FC",
              boxShadow: "0 0 6px 1px rgba(125,211,252,0.8)",
              opacity: op,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Perspective grid floor. */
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
        <line
          key={y}
          x1={0}
          y1={y}
          x2={W}
          y2={y}
          stroke="rgba(56,189,248,0.30)"
          strokeWidth={1}
        />
      ))}
      {bottoms.map((bx) => (
        <line
          key={bx}
          x1={360}
          y1={-60}
          x2={bx}
          y2={FLOOR_H}
          stroke="rgba(56,189,248,0.22)"
          strokeWidth={1}
        />
      ))}
    </svg>
  );
};

/** HUD corner brackets + top status line. */
const HudFrame: React.FC<{ status?: string }> = ({ status = "● ONLINE" }) => {
  const frame = useCurrentFrame();
  const blink = frame % 30 < 15 ? 1 : 0.25;
  const corner = (style: React.CSSProperties) => (
    <div
      style={{
        position: "absolute",
        width: 30,
        height: 30,
        borderColor: "rgba(34,211,238,0.75)",
        ...style,
      }}
    />
  );
  return (
    <>
      {corner({ left: 16, top: 16, borderTop: "2px solid", borderLeft: "2px solid" })}
      {corner({ right: 16, top: 16, borderTop: "2px solid", borderRight: "2px solid" })}
      {corner({ left: 16, bottom: 16, borderBottom: "2px solid", borderLeft: "2px solid" })}
      {corner({ right: 16, bottom: 16, borderBottom: "2px solid", borderRight: "2px solid" })}
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 15,
          letterSpacing: 5,
          color: "rgba(125,211,252,0.75)",
        }}
      >
        JINING GDP TERMINAL
      </div>
      <div
        style={{
          position: "absolute",
          top: 22,
          right: 56,
          fontSize: 13,
          letterSpacing: 2,
          color: "#34D399",
          opacity: blink,
        }}
      >
        {status}
      </div>
    </>
  );
};

const Footer: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 1252,
      textAlign: "center",
      fontFamily: FONT,
      fontSize: 16,
      color: "#64748B",
    }}
  >
    {SOURCE_LINE}
  </div>
);

/* ---------- skyline ---------- */

/** Value tags sit above the tower tops. A single-line value tag (~104px
 * wide) is still wider than the tower pitch (62px), so neighbouring tags
 * always overlap horizontally and must be separated vertically. Compute
 * each tag's top greedily, left to right: start just above its tower, and
 * if it would collide with an already-placed tag, push it up (preferred)
 * or down onto its own tower body (fallback). During a rank swap two
 * towers can sit less than one full slot apart, so every placed tag within
 * ~2 slots must be checked, not just the immediate neighbour. */
const TAG_H = 38; // single-line value tag height incl. padding + border
const TAG_GAP = 8;

function computeLabelTops(rows: SkyRow[]): Record<string, number> {
  const bySlot = [...rows].sort((a, b) => a.rankFloat - b.rankFloat);
  const tops: Record<string, number> = {};
  const placed: { slot: number; top: number }[] = [];
  for (const r of bySlot) {
    const top = BASE_Y - Math.max(6, (r.value / MAX_VALUE) * MAX_TOWER_H);
    const ideal = top - 46;
    let t = ideal;
    // Repeat the pass: pushing down for one neighbour can re-collide
    // with an earlier one.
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

/** County names sit below the tower bases, one per tower, moving with it.
 * A name at 19px bold is ~57px wide, just inside the 62px pitch, so at
 * rest neighbours never collide. During a rank swap two towers pass
 * through each other and their names would overlap, so compute a vertical
 * row offset greedily, left to right: if a name would collide with an
 * already-placed name on the same row, push it down one full block
 * (52px = name line + landmark line), so a pushed-down name never lands
 * on another tower's landmark line. At most two towers ever collide at
 * once (neighbours sit a full pitch away), so two rows always suffice. */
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

type SkyRow = {
  name: string;
  value: number;
  rankFloat: number;
  rank: number;
};

function skyState(yearFloat: number): { rows: SkyRow[]; year: number } {
  const clamped = Math.min(Math.max(yearFloat, YEARS[0]), YEARS[YEARS.length - 1]);
  const seg = Math.min(Math.floor(clamped - YEARS[0]), YEARS.length - 2);
  const y0 = YEARS[seg];
  const y1 = YEARS[seg + 1];
  const p = clamped - y0;

  const rankAt = (year: number): Record<string, number> => {
    const sorted = [...COUNTIES].sort((a, b) => DATA[year][b.name] - DATA[year][a.name]);
    const r: Record<string, number> = {};
    sorted.forEach((c, i) => {
      r[c.name] = i;
    });
    return r;
  };

  const r0 = rankAt(y0);
  const r1 = rankAt(y1);
  // Rank slides concentrate around the value-crossover point (p ≈ 0.35–0.44).
  const q = Math.min(Math.max((p - 0.2) / 0.4, 0), 1);
  const e = q * q * (3 - 2 * q);

  const rows: SkyRow[] = COUNTIES.map((c) => {
    const v0 = DATA[y0][c.name];
    const v1 = DATA[y1][c.name];
    return {
      name: c.name,
      value: v0 + (v1 - v0) * p,
      rankFloat: r0[c.name] + (r1[c.name] - r0[c.name]) * e,
      rank: 0,
    };
  });
  // Exact integer rank from current interpolated values.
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
  grow?: number; // 0..1, hook silhouette growth
  labelOpacity?: number;
  nameOffset?: number; // vertical row offset for the name below the base
}> = ({ row, showLabel, labelTop, grow = 1, labelOpacity = 1, nameOffset = 0 }) => {
  const color = NEON[row.name] ?? CYAN;
  const isLeader = row.rank === 1;
  const height = Math.max(6, (row.value / MAX_VALUE) * MAX_TOWER_H) * grow;
  const top = BASE_Y - height;
  const centerX = LEFT + row.rankFloat * PITCH + TW / 2;
  const landmark = LANDMARKS[row.name];
  // Keep value tags inside the frame (edge towers would otherwise clip).
  const labelLeft = Math.min(Math.max(centerX - 52, 6), W - 110);

  return (
    <>
      {/* floor glow under the tower */}
      <div
        style={{
          position: "absolute",
          left: centerX - 34,
          top: BASE_Y - 4,
          width: 68,
          height: 14,
          borderRadius: "50%",
          background: `radial-gradient(ellipse at center, ${color}55 0%, transparent 70%)`,
        }}
      />
      {/* tower body */}
      <div
        style={{
          position: "absolute",
          left: LEFT + row.rankFloat * PITCH,
          top,
          width: TW,
          height,
          background: `linear-gradient(180deg, ${color} 0%, #0E4C7A 42%, #081B33 100%)`,
          boxShadow: `0 0 16px 1px ${color}66, 0 0 44px 8px ${color}2E`,
          overflow: "hidden",
        }}
      >
        {/* lit windows */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: towerWindows(hashStr(row.name)),
            backgroundSize: "46px 24px",
            backgroundRepeat: "repeat-y",
          }}
        />
        {/* neon roof edge */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            backgroundColor: isLeader ? GOLD : "#E0F2FE",
            boxShadow: `0 0 10px 2px ${color}`,
          }}
        />
        {/* rank badge on the tower top */}
        {showLabel && (
          <div
            style={{
              position: "absolute",
              left: TW / 2 - 10,
              top: 7,
              width: 20,
              height: 20,
              borderRadius: "50%",
              backgroundColor: "rgba(3,12,28,0.88)",
              border: `1px solid ${isLeader ? GOLD : color}99`,
              textAlign: "center",
              fontFamily: FONT,
              fontSize: 13,
              fontWeight: 800,
              lineHeight: "20px",
              color: isLeader ? GOLD : "#E0F2FE",
            }}
          >
            {row.rank}
          </div>
        )}
      </div>
      {/* value tag above the tower top (name lives below the base) */}
      {showLabel && (
        <div
          style={{
            position: "absolute",
            left: labelLeft,
            top: labelTop,
            width: 104,
            padding: "5px 2px 6px",
            textAlign: "center",
            backgroundColor: "rgba(3,12,28,0.85)",
            border: `1px solid ${isLeader ? GOLD : color}99`,
            borderRadius: 6,
            boxShadow: `0 0 12px 1px ${color}44`,
            opacity: labelOpacity,
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontSize: 19,
              fontWeight: 700,
              color: isLeader ? GOLD : CYAN,
              whiteSpace: "nowrap",
              lineHeight: 1.3,
            }}
          >
            {fmtValue(row.value)}
          </div>
        </div>
      )}
      {/* county name below the tower base, moves with the tower */}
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
            color: WHITE,
            whiteSpace: "nowrap",
            textShadow: "0 0 6px rgba(0,0,0,0.9), 0 1px 2px rgba(0,0,0,0.8)",
          }}
        >
          {row.name}
        </div>
      )}
      {/* landmark tag directly under the name */}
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
            color: "#7FA8C9",
            whiteSpace: "nowrap",
            textShadow: "0 0 6px rgba(0,0,0,0.9)",
          }}
        >
          · {landmark} ·
        </div>
      )}
    </>
  );
};

/** Year timeline: thin progress line + dots, sits on the floor. */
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
                color: isCurrent ? CYAN : "#5B7A99",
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
                backgroundColor: active ? CYAN : "#334155",
                boxShadow: isCurrent ? "0 0 10px 2px rgba(34,211,238,0.8)" : "none",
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
          backgroundColor: "rgba(148,163,184,0.25)",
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
          backgroundColor: CYAN,
          borderRadius: 2,
          boxShadow: "0 0 8px 1px rgba(34,211,238,0.7)",
        }}
      />
    </>
  );
};

/* ---------- hook / opening (frames 0-89) ---------- */

const HookCard: React.FC = () => {
  const frame = useCurrentFrame();
  const textOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const grow = interpolate(frame, [8, 80], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const { rows } = skyState(2024);
  return (
    <AbsoluteFill>
      <TechBg />
      <HudFrame status="● REC" />
      <FloorGrid />
      {/* silhouette skyline rising in */}
      <div style={{ opacity: 0.32 * grow }}>
        {rows.map((r) => (
          <Tower key={r.name} row={r} showLabel={false} labelTop={0} grow={grow} />
        ))}
      </div>
      <div style={{ opacity: textOpacity, position: "absolute", inset: 0 }}>
        <div
          style={{
            position: "absolute",
            top: 372,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 54,
            fontWeight: 800,
            letterSpacing: 6,
            color: WHITE,
            textShadow: "0 0 24px rgba(232,244,255,0.55)",
          }}
        >
          济宁最富的区
        </div>
        <div
          style={{
            position: "absolute",
            top: 462,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 80,
            fontWeight: 800,
            color: CYAN,
            textShadow: "0 0 28px rgba(34,211,238,0.85), 0 0 60px rgba(34,211,238,0.4)",
          }}
        >
          竟然不是任城？
        </div>
        <div
          style={{
            position: "absolute",
            top: 590,
            left: (W - 90) / 2,
            width: 90,
            height: 4,
            backgroundColor: GOLD,
            borderRadius: 2,
            boxShadow: "0 0 12px 2px rgba(251,191,36,0.7)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 626,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 30,
            color: "#CBD5E1",
          }}
        >
          2020–2024 各县市区人均GDP
        </div>
        <div
          style={{
            position: "absolute",
            top: 682,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 22,
            letterSpacing: 6,
            color: MUTED,
          }}
        >
          未来之城 · 数据终端
        </div>
      </div>
      <Footer />
    </AbsoluteFill>
  );
};

/* ---------- skyline race ---------- */

const Skyline: React.FC<{ raceFrame: number }> = ({ raceFrame }) => {
  const yearFloat =
    YEARS[0] + Math.max(0, raceFrame - HOLD_FRAMES) / SEG_FRAMES;
  const { rows, year } = skyState(yearFloat);
  const labelTops = computeLabelTops(rows);
  const nameOffsets = computeNameOffsets(rows);
  const fadeIn = interpolate(raceFrame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 兖州区 crosses 100,000 during 2020→2021 (p ≈ 0.384); callout lives
  // from the crossing until the 2022 segment starts.
  const calloutOpacity = interpolate(
    yearFloat,
    [2020.384, 2020.5, 2021.85, 2022.0],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const yanzhou = rows.find((r) => r.name === "兖州区");
  const yzCenterX = yanzhou ? LEFT + yanzhou.rankFloat * PITCH + TW / 2 : 0;
  // Callout sits just above 兖州区's tag.
  const calloutTop = (yanzhou ? labelTops["兖州区"] : 400) - 52;

  // 2023 revision footnote, shown through the 2023 segment.
  const noteOpacity = interpolate(yearFloat, [2023, 2023.1, 2023.9, 2024], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TechBg />
      <HudFrame />
      <FloorGrid />

      {/* header */}
      <div
        style={{
          position: "absolute",
          top: 40,
          left: 28,
          fontFamily: FONT,
          fontSize: 40,
          fontWeight: 800,
          color: WHITE,
          textShadow: "0 0 18px rgba(34,211,238,0.45)",
        }}
      >
        各县市区人均GDP
      </div>
      <div
        style={{
          position: "absolute",
          top: 92,
          left: 28,
          fontFamily: FONT,
          fontSize: 16,
          letterSpacing: 5,
          color: CYAN,
        }}
      >
        JINING · PER-CAPITA GDP
      </div>
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 28,
          fontFamily: FONT,
          fontSize: 68,
          fontWeight: 800,
          color: CYAN,
          lineHeight: 1,
          textShadow: "0 0 24px rgba(34,211,238,0.8)",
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
          color: AMBER,
          opacity: noteOpacity,
          textAlign: "right",
        }}
      >
        2023年经第五次经济普查修订
      </div>
      <div
        style={{
          position: "absolute",
          top: 128,
          left: 28,
          width: 664,
          height: 1,
          backgroundColor: "rgba(34,211,238,0.35)",
        }}
      />

      {/* towers */}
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

      {/* 100k callout */}
      {calloutOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            left: Math.max(8, yzCenterX - 78),
            top: calloutTop,
            width: 156,
            padding: "7px 4px",
            textAlign: "center",
            fontFamily: FONT,
            fontSize: 21,
            fontWeight: 800,
            color: GOLD,
            backgroundColor: "rgba(3,12,28,0.9)",
            border: `1px solid ${GOLD}`,
            borderRadius: 6,
            boxShadow: "0 0 16px 2px rgba(251,191,36,0.5)",
            opacity: calloutOpacity,
            whiteSpace: "nowrap",
          }}
        >
          ◆ 首个破 10 万
        </div>
      )}

      <Timeline yearFloat={yearFloat} />
      <Footer />
    </AbsoluteFill>
  );
};

/* ---------- end card: final 2024 skyline ---------- */

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - HOOK_FRAMES - RACE_FRAMES;
  const opacity = interpolate(local, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const { rows } = skyState(2024);
  const labelTops = computeLabelTops(rows);
  const nameOffsets = computeNameOffsets(rows);
  return (
    <AbsoluteFill>
      <TechBg />
      <HudFrame />
      <FloorGrid />
      <div style={{ opacity, position: "absolute", inset: 0 }}>
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 28,
            fontFamily: FONT,
            fontSize: 40,
            fontWeight: 800,
            color: WHITE,
            textShadow: "0 0 18px rgba(34,211,238,0.45)",
          }}
        >
          2024年最终排名
        </div>
        <div
          style={{
            position: "absolute",
            top: 100,
            left: 28,
            fontFamily: FONT,
            fontSize: 32,
            fontWeight: 800,
            color: GOLD,
            textShadow: "0 0 18px rgba(251,191,36,0.7)",
          }}
        >
          兖州区连续五年第一
        </div>
        <div
          style={{
            position: "absolute",
            top: 100,
            right: 28,
            fontFamily: FONT,
            fontSize: 68,
            fontWeight: 800,
            color: CYAN,
            lineHeight: 1,
            textShadow: "0 0 24px rgba(34,211,238,0.8)",
          }}
        >
          2024<span style={{ fontSize: 32 }}>年</span>
        </div>
        {rows.map((r) => (
          <Tower
            key={r.name}
            row={r}
            showLabel
            labelTop={labelTops[r.name]}
            nameOffset={nameOffsets[r.name]}
          />
        ))}
        <Timeline yearFloat={2024} />
      </div>
      <Footer />
    </AbsoluteFill>
  );
};

/* ---------- root ---------- */

export const JiningGdp: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <Audio src={staticFile("bgm.mp3")} volume={0.5} />
      {frame < HOOK_FRAMES ? (
        <HookCard />
      ) : frame < HOOK_FRAMES + RACE_FRAMES ? (
        <Skyline raceFrame={frame - HOOK_FRAMES} />
      ) : (
        <EndCard />
      )}
    </>
  );
};

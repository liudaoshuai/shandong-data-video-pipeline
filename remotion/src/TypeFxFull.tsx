import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TYPEFXFULL } from "./typefx-full-data";

type City = {
  name: string;
  rank: number;
  value: number;
  valueStr: string;
  fill: string;
  path: string;
  bbox: { x: number; y: number; w: number; h: number };
  cx: number;
  cy: number;
  lx: number;
  ly: number;
};
type Seg = {
  kind: string;
  city: string | null;
  big: boolean;
  start: number;
  land: number;
  typeStart: number;
  ding: number | null;
  lines: string[];
  lineCounts: number[];
  charFrames: number[];
};
const DATA = TYPEFXFULL as unknown as {
  fps: number;
  totalFrames: number;
  endCardStart: number;
  cities: City[];
  segments: Seg[];
};
export const TYPEFXFULL_FRAMES = DATA.totalFrames;

const PAPER = "#F6F1E7";
const INK = "#1C1C20";
const GRAY = "#706A60";
const RED = "#CE2D26";
const GOLD = "#F7C742";
const CARD = "#17171A";
const CREAM = "#F3EEE1";
const FONT = "'Noto Sans CJK SC','Noto Sans SC',sans-serif";
const MONO = "'Noto Sans Mono','Noto Sans CJK SC',monospace";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

const lum = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const bracketPath = (
  b: { x: number; y: number; w: number; h: number },
  pad: number,
  arm: number,
) => {
  const x0 = b.x - pad;
  const y0 = b.y - pad;
  const x1 = b.x + b.w + pad;
  const y1 = b.y + b.h + pad;
  return [
    `M${x0 + arm},${y0} L${x0},${y0} L${x0},${y0 + arm}`,
    `M${x1 - arm},${y0} L${x1},${y0} L${x1},${y0 + arm}`,
    `M${x1 - arm},${y1} L${x1},${y1} L${x1},${y1 - arm}`,
    `M${x0 + arm},${y1} L${x0},${y1} L${x0},${y1 - arm}`,
  ].join(" ");
};

const ActiveCity: React.FC<{ seg: Seg; next?: Seg; city: City }> = ({
  seg,
  next,
  city,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < seg.start) return null;
  if (next && frame >= next.start + 9) return null;

  const p = easeOutCubic(clamp01((frame - seg.start) / (seg.land - seg.start)));
  const fadeOut = next
    ? interpolate(frame, [next.start, next.start + 8], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const bracketScale = interpolate(p, [0, 1], [1.3, 1]);
  const bracketOpacity = Math.min(1, p * 3.2) * fadeOut;

  const spr = spring({
    frame: Math.max(0, frame - (seg.land - 2)),
    fps,
    config: { damping: 11.5, stiffness: 175, mass: 0.85 },
  });
  const amp = seg.big ? 0.115 : 0.07;
  const popScale = 1 + amp * spr * fadeOut;
  const glowOpacity = Math.min(1, p * 2.4) * fadeOut;

  const pad = 18;
  const arm = seg.big ? 42 : 34;
  const bcx = city.bbox.x + city.bbox.w / 2;
  const bcy = city.bbox.y + city.bbox.h / 2;

  return (
    <g>
      <g
        transform={`translate(${city.cx} ${city.cy}) scale(${popScale}) translate(${-city.cx} ${-city.cy})`}
        opacity={glowOpacity}
      >
        <path d={city.path} fill="none" stroke={RED} strokeWidth={13} opacity={0.16} fillRule="evenodd" />
        <path d={city.path} fill="none" stroke={RED} strokeWidth={6.5} opacity={0.38} fillRule="evenodd" />
        <path d={city.path} fill={city.fill} stroke="#FFF7EA" strokeWidth={2.6} fillRule="evenodd" />
      </g>
      <g
        transform={`translate(${bcx} ${bcy}) scale(${bracketScale}) translate(${-bcx} ${-bcy})`}
        opacity={bracketOpacity}
      >
        <path
          d={bracketPath(city.bbox, pad, arm)}
          fill="none"
          stroke={RED}
          strokeWidth={seg.big ? 9 : 7}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

const Readout: React.FC = () => {
  const frame = useCurrentFrame();
  const segs = DATA.segments;
  let di = -1;
  for (let i = 0; i < segs.length; i++) if (frame >= segs[i].land) di = i;
  const seg = di >= 0 ? segs[di] : null;
  const prev = di > 0 ? segs[di - 1] : null;
  const next = di >= 0 && di + 1 < segs.length ? segs[di + 1] : null;

  const allChars = seg ? seg.lines.flatMap((l) => [...l]) : [];
  let revealed = 0;
  if (seg) for (const f of seg.charFrames) if (f <= frame) revealed++;

  // 按行切分已揭示文字
  const lineTexts: string[] = [];
  if (seg) {
    let off = 0;
    for (let li = 0; li < seg.lines.length; li++) {
      const cnt = seg.lineCounts[li];
      lineTexts.push(
        allChars.slice(off, off + cnt).slice(0, Math.max(0, revealed - off)).join(""),
      );
      off += cnt;
    }
  }
  // 光标所在行 = 最后一个有字的行
  let cursorLine = 0;
  lineTexts.forEach((t, i) => {
    if (t.length > 0) cursorLine = i;
  });

  const cursorUntil = seg
    ? next
      ? next.land
      : DATA.endCardStart + 4
    : Number.POSITIVE_INFINITY;
  const cursorOn = frame < cursorUntil && frame % 28 < 18;
  const cursor = (
    <span
      style={{
        display: "inline-block",
        width: 19,
        height: 38,
        marginLeft: 7,
        backgroundColor: "#E9E2CF",
        verticalAlign: "-5px",
        opacity: cursorOn ? 0.92 : 0,
      }}
    />
  );

  const cardIn = interpolate(frame, [2, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 卡高: 三行段（东营）更高, 切换时 8 帧平滑过渡
  const hFor = (s: Seg | null) => (s && s.lines.length >= 3 ? 300 : 218);
  let cardH = hFor(seg);
  if (seg && frame < seg.land + 8) {
    cardH = interpolate(frame, [seg.land, seg.land + 8], [hFor(prev), hFor(seg)], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  const lineStyle = (li: number): React.CSSProperties =>
    li === 0
      ? { fontSize: 43, fontWeight: 700, lineHeight: "58px", letterSpacing: 1, whiteSpace: "nowrap" }
      : li === 1
        ? { fontSize: 41, lineHeight: "58px", marginTop: 14, whiteSpace: "nowrap" }
        : { fontSize: 36, lineHeight: "50px", marginTop: 12, whiteSpace: "nowrap" };

  return (
    <div
      style={{
        position: "absolute",
        left: 56,
        top: 1214,
        width: 968,
        height: cardH,
        backgroundColor: CARD,
        borderRadius: 20,
        opacity: cardIn,
        transform: `translateY(${interpolate(cardIn, [0, 1], [14, 0])}px)`,
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: 9, height: "100%", backgroundColor: RED }} />
      <div
        style={{
          position: "absolute",
          left: 46,
          top: 36,
          right: 40,
          fontFamily: MONO,
          color: CREAM,
        }}
      >
        {lineTexts.map((txt, li) => (
          <div key={li} style={lineStyle(li)}>
            {[...txt].map((ch, i) => (
              <span key={i} style={li > 0 && /[0-9,]/.test(ch) ? { color: GOLD } : undefined}>
                {ch}
              </span>
            ))}
            {li === cursorLine && cursor}
          </div>
        ))}
      </div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const E = DATA.endCardStart;
  const inP = easeOutCubic(clamp01((frame - E) / 10));
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, fontFamily: FONT }}>
      {/* 品牌头（与正片一致） */}
      <div style={{ position: "absolute", left: 56, top: 50, width: 54, height: 54, backgroundColor: RED, color: "#fff", fontSize: 37, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
        数
      </div>
      <div style={{ position: "absolute", left: 128, top: 54, fontSize: 45, fontWeight: 700, color: INK, letterSpacing: 10 }}>
        看山东
      </div>
      <div style={{ position: "absolute", left: 56, top: 130, width: 968, height: 3, backgroundColor: INK }} />

      {/* 黑条主卡 */}
      <div
        style={{
          position: "absolute",
          left: 56,
          top: 560,
          width: 968,
          backgroundColor: CARD,
          padding: "64px 60px 68px",
          transform: `translateY(${interpolate(inP, [0, 1], [26, 0])}px)`,
          opacity: inP,
        }}
      >
        <div style={{ width: 64, height: 6, backgroundColor: RED, marginBottom: 34 }} />
        <div style={{ fontSize: 54, fontWeight: 700, color: CREAM, letterSpacing: 3, lineHeight: "76px" }}>
          第一名比最后一名
        </div>
        <div style={{ fontSize: 54, fontWeight: 700, color: CREAM, letterSpacing: 3, lineHeight: "96px", marginTop: 6 }}>
          多 <span style={{ color: GOLD, fontSize: 88, fontFamily: MONO, letterSpacing: 0 }}>32,643</span> 元
        </div>
      </div>

      {/* 次行 + 互动行 */}
      <div style={{ position: "absolute", left: 0, top: 1120, width: 1080, textAlign: "center", opacity: inP }}>
        <div style={{ fontSize: 43, fontWeight: 700, color: INK, letterSpacing: 2 }}>
          下期：山东县级市 GDP 排名
        </div>
        <div style={{ fontSize: 43, fontWeight: 700, color: RED, letterSpacing: 2, marginTop: 40 }}>
          你家乡排第几？评论区报城市
        </div>
      </div>

      {/* 角标 */}
      <div style={{ position: "absolute", left: 56, bottom: 64, fontSize: 26, color: GRAY, letterSpacing: 3 }}>
        数看山东 · 用数据看懂山东
      </div>
      <div style={{ position: "absolute", right: 56, bottom: 64, fontSize: 22, color: "#8A8478" }}>
        数据来源：各市2025年统计公报
      </div>
    </AbsoluteFill>
  );
};

export const TypeFxFull: React.FC = () => {
  const frame = useCurrentFrame();
  const sceneIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const E = DATA.endCardStart;
  const sceneOut = interpolate(frame, [E, E + 6], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const endIn = interpolate(frame, [E, E + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cityByName = new Map(DATA.cities.map((c) => [c.name, c]));
  const citySegs = DATA.segments.filter((s) => s.kind === "city");

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, fontFamily: FONT }}>
      <div style={{ position: "absolute", inset: 0, opacity: sceneIn * sceneOut }}>
        {/* 品牌头（模板A语言） */}
        <div style={{ position: "absolute", left: 56, top: 50, width: 54, height: 54, backgroundColor: RED, color: "#fff", fontSize: 37, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
          数
        </div>
        <div style={{ position: "absolute", left: 128, top: 54, fontSize: 45, fontWeight: 700, color: INK, letterSpacing: 10 }}>
          看山东
        </div>
        <div style={{ position: "absolute", right: 56, top: 66, fontSize: 27, color: GRAY, letterSpacing: 1 }}>
          数据地图 · 2025年度
        </div>
        <div style={{ position: "absolute", left: 56, top: 130, width: 968, height: 3, backgroundColor: INK }} />

        {/* 标题 */}
        <div style={{ position: "absolute", left: 54, top: 162, fontSize: 97, fontWeight: 700, color: INK, letterSpacing: 2 }}>
          山东16市<span style={{ color: RED }}>收入排名</span>
        </div>
        <div style={{ position: "absolute", left: 56, top: 292, fontSize: 29, color: GRAY }}>
          2025年 · 全体居民人均可支配收入 · 单位：元
        </div>

        {/* 地图层 */}
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform="translate(10 13)" opacity={0.55}>
            {DATA.cities.map((c) => (
              <path key={`s${c.name}`} d={c.path} fill="#D5CEBF" fillRule="evenodd" />
            ))}
          </g>
          {DATA.cities.map((c) => (
            <path key={c.name} d={c.path} fill={c.fill} stroke="#FAF6EE" strokeWidth={2} fillRule="evenodd" />
          ))}
          {citySegs.map((seg) => {
            const idx = DATA.segments.indexOf(seg);
            return (
              <ActiveCity
                key={seg.city}
                seg={seg}
                next={DATA.segments[idx + 1]}
                city={cityByName.get(seg.city!)!}
              />
            );
          })}
          {DATA.cities.map((c) => {
            const light = lum(c.fill) < 0.6;
            const col = light ? "#FBF6EA" : INK;
            return (
              <g key={`l${c.name}`}>
                <text x={c.lx} y={c.ly} textAnchor="middle" fontSize={25} fontWeight={700} fill={col} fontFamily={FONT}>
                  {c.name}
                </text>
                <text x={c.lx} y={c.ly + 29} textAnchor="middle" fontSize={20.5} fill={col} opacity={0.82} fontFamily={FONT}>
                  {c.valueStr}
                </text>
              </g>
            );
          })}
        </svg>

        {/* 打字机数据读出卡 */}
        <Readout />
      </div>

      {/* 结尾定格卡 */}
      {frame >= E && (
        <div style={{ position: "absolute", inset: 0, opacity: endIn }}>
          <EndCard />
        </div>
      )}

      <Audio src={staticFile("typefx-full-audio.wav")} />
    </AbsoluteFill>
  );
};

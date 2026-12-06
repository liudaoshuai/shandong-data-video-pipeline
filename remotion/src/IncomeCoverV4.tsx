import React from "react";
import { AbsoluteFill } from "remotion";

// ---------------------------------------------------------------------------
// 《数看山东》收入篇封面 v4 — 与正片同一视觉系统：黎明天空 + 曜石镜面地台
// 1080×1440 静帧。数据为 2025 年全体居民人均可支配收入（元）。
// ---------------------------------------------------------------------------

const FONT = "'Noto Sans CJK SC', 'Noto Sans SC', sans-serif";
const NAVY = "#0F2F5C";

const MINI: { name: string; value: string; h: number; color: string }[] = [
  { name: "任城区", value: "52,807", h: 300, color: "#E8A33D" },
  { name: "兖州区", value: "48,641", h: 276, color: "#2F7FD0" },
  { name: "邹城市", value: "42,864", h: 243, color: "#2B6CB0" },
  { name: "微山县", value: "36,830", h: 209, color: "#3A9AD9" },
  { name: "鱼台县", value: "32,596", h: 185, color: "#C8433C" },
];

export const IncomeCoverV4: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #1D63B8 0%, #3E8BD8 30%, #8FC3F0 56%, #D9EAFB 78%, #FDEBC8 100%)",
        fontFamily: FONT,
        overflow: "hidden",
      }}
    >
      {/* sun glow */}
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 700,
          width: 640,
          height: 640,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,214,130,0.55) 0%, rgba(255,214,130,0) 62%)",
        }}
      />
      {/* clouds */}
      {[
        { x: 90, y: 210, w: 300 },
        { x: 640, y: 130, w: 360 },
        { x: 330, y: 420, w: 220 },
      ].map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: c.x,
            top: c.y,
            width: c.w,
            height: c.w * 0.3,
            borderRadius: "50%",
            backgroundColor: "rgba(255,255,255,0.5)",
            filter: "blur(18px)",
          }}
        />
      ))}
      {/* gold rising arrow */}
      <svg
        width={1080}
        height={760}
        viewBox="0 0 1080 760"
        style={{ position: "absolute", left: 0, top: 430, opacity: 0.45 }}
      >
        <path
          d="M -20 700 C 300 610, 560 470, 830 260 L 950 140"
          fill="none"
          stroke="#F2B33D"
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path d="M 898 128 L 990 116 L 954 190 Z" fill="#F2B33D" />
      </svg>

      {/* top line + seal */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 22,
        }}
      >
        <div style={{ width: 120, height: 1, backgroundColor: "rgba(255,255,255,0.85)" }} />
        <div
          style={{
            fontSize: 27,
            letterSpacing: 10,
            color: "#FFF",
            textShadow: "0 1px 6px rgba(18,50,94,0.45)",
          }}
        >
          孔孟之乡 · 运河之都
        </div>
        <div style={{ width: 120, height: 1, backgroundColor: "rgba(255,255,255,0.85)" }} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 40,
          width: 46,
          height: 46,
          borderRadius: 6,
          backgroundColor: "#C0392B",
          color: "#FFF",
          fontSize: 20,
          fontWeight: 700,
          lineHeight: "23px",
          textAlign: "center",
          boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
        }}
      >
        山<br />东
      </div>

      {/* big title */}
      <div
        style={{
          position: "absolute",
          top: 118,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: 218,
          fontWeight: 900,
          letterSpacing: 26,
          color: NAVY,
          textShadow: "0 3px 0 rgba(255,255,255,0.5)",
        }}
      >
        济宁
      </div>
      {/* navy band */}
      <div
        style={{
          position: "absolute",
          top: 392,
          left: 54,
          right: 54,
          height: 128,
          background: "linear-gradient(180deg, #17457E 0%, #0F2F5C 100%)",
          borderRadius: 10,
          boxShadow: "0 10px 26px rgba(5,13,32,0.4), inset 0 2px 0 rgba(255,255,255,0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontSize: 84, fontWeight: 900, letterSpacing: 8, color: "#FFF" }}>
          人均可支配<span style={{ color: "#F2B33D" }}>收入</span>
        </div>
      </div>
      {/* hook pill */}
      <div
        style={{
          position: "absolute",
          top: 556,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            background: "linear-gradient(180deg, #FFF7E0 0%, #F5DFB4 100%)",
            border: "2px solid #D9A441",
            borderRadius: 999,
            padding: "16px 52px",
            fontSize: 47,
            fontWeight: 800,
            color: NAVY,
            boxShadow: "0 8px 22px rgba(120,72,10,0.35)",
          }}
        >
          谁更<span style={{ color: "#C8433C" }}>有钱</span>？谁在
          <span style={{ color: "#C8433C" }}>逆袭</span>？
        </div>
      </div>

      {/* dark glossy floor */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1058,
          height: 382,
          background: "linear-gradient(180deg, #10264A 0%, #0A1A36 45%, #050D20 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1057,
          height: 2,
          backgroundColor: "rgba(255,255,255,0.75)",
          boxShadow: "0 0 14px 3px rgba(160,210,255,0.55)",
        }}
      />

      {/* floor glow under the skyline */}
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: 1000,
          height: 130,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse, rgba(130,190,255,0.30) 0%, rgba(130,190,255,0) 70%)",
          filter: "blur(6px)",
        }}
      />
      {/* mini glossy skyline */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1058 - 330,
          height: 330,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: 44,
        }}
      >
        {MINI.map((c) => (
          <div key={c.name} style={{ width: 118, textAlign: "center" }}>
            <div
              style={{
                display: "inline-block",
                background: "linear-gradient(180deg, #FFFFFF 0%, #DCEEFF 100%)",
                borderRadius: 8,
                padding: "5px 12px",
                fontSize: 27,
                fontWeight: 800,
                color: c.name === "任城区" ? "#B45309" : NAVY,
                boxShadow: "0 5px 14px rgba(5,13,32,0.3)",
                marginBottom: 12,
                whiteSpace: "nowrap",
              }}
            >
              {c.value}
            </div>
            <div
              style={{
                height: c.h,
                borderRadius: "4px 4px 0 0",
                background: `linear-gradient(180deg, color-mix(in srgb, ${c.color} 78%, #FFFFFF) 0%, ${c.color} 34%, color-mix(in srgb, ${c.color} 62%, #0B2447) 100%)`,
                boxShadow:
                  "inset 0 22px 26px rgba(255,255,255,0.30), inset 2px 0 3px rgba(255,255,255,0.4), inset -2px 0 4px rgba(4,12,28,0.3)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -8,
                  bottom: -8,
                  left: "38%",
                  width: 20,
                  background:
                    "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0) 100%)",
                  transform: "skewX(-10deg)",
                  filter: "blur(1.5px)",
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
            </div>
          </div>
        ))}
      </div>
      {/* names + reflections on the floor */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1076,
          display: "flex",
          justifyContent: "center",
          gap: 44,
        }}
      >
        {MINI.map((c) => (
          <div
            key={c.name}
            style={{
              width: 118,
              textAlign: "center",
              fontSize: 27,
              fontWeight: 800,
              color: "#EAF3FF",
              textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            }}
          >
            {c.name}
          </div>
        ))}
      </div>

      {/* bottom brand line */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1330,
          textAlign: "center",
          fontSize: 26,
          letterSpacing: 4,
          color: "rgba(190,215,245,0.75)",
        }}
      >
        数看山东 · 2020–2025 六年全榜
      </div>
    </AbsoluteFill>
  );
};

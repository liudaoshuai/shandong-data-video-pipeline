import { Composition } from "remotion";
import { JiningGdp, TOTAL_FRAMES } from "./JiningGdp";
import { IncomeRaceV4, INCOME_V4_FRAMES } from "./IncomeRaceV4";
import { TypeFxFull, TYPEFXFULL_FRAMES } from "./TypeFxFull";

// Minimal root for the open-source release: three representative
// compositions from the 数看山东 (Data Shandong) production pipeline.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* County-level GDP race — Jining's districts & counties, 2020–2025 */}
      <Composition
        id="JiningGdp"
        component={JiningGdp}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={720}
        height={1280}
      />
      {/* Per-capita disposable income ranking of Shandong's 16 cities */}
      <Composition
        id="IncomeRaceV4"
        component={IncomeRaceV4}
        durationInFrames={INCOME_V4_FRAMES}
        fps={30}
        width={720}
        height={1280}
      />
      {/* Signature piece: flat map + pop-up frame + typewriter data readout,
          with a fully synthesized typewriter SFX track (see tools/gen_typefx.py) */}
      <Composition
        id="TypeFxFull"
        component={TypeFxFull}
        durationInFrames={TYPEFXFULL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};

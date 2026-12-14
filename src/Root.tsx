import React from "react";
import { Composition } from "remotion";
import {
  TechTest1_QueenHoldingKael,
  TechTest2_MaidHappinessToFear,
  TechTest3_CommanderCorridor,
  TechTest4_SunKingdomFlythrough,
  TechTest5_LightingComparison,
  TechTest6_KaelSupernaturalShadow,
} from "./compositions/TechnicalTests";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TechTest1-QueenHoldingKael"
        component={TechTest1_QueenHoldingKael}
        durationInFrames={150}
        fps={30}
        width={720}
        height={1280}
      />
      <Composition
        id="TechTest2-MaidHappinessToFear"
        component={TechTest2_MaidHappinessToFear}
        durationInFrames={150}
        fps={30}
        width={720}
        height={1280}
      />
      <Composition
        id="TechTest3-CommanderCorridor"
        component={TechTest3_CommanderCorridor}
        durationInFrames={150}
        fps={30}
        width={720}
        height={1280}
      />
      <Composition
        id="TechTest4-SunKingdomFlythrough"
        component={TechTest4_SunKingdomFlythrough}
        durationInFrames={240}
        fps={30}
        width={720}
        height={1280}
      />
      <Composition
        id="TechTest5-LightingComparison"
        component={TechTest5_LightingComparison}
        durationInFrames={240}
        fps={30}
        width={720}
        height={1280}
      />
      <Composition
        id="TechTest6-KaelSupernaturalShadow"
        component={TechTest6_KaelSupernaturalShadow}
        durationInFrames={150}
        fps={30}
        width={720}
        height={1280}
      />
    </>
  );
};

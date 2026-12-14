import React from "react";
import { Composition } from "remotion";
import {
  Phase06_Test01_QueenAndKael,
  Phase06_Test02_MaidEmotionalActing,
  Phase06_Test03_CommanderWalking,
  Phase06_Test04_CharacterHandover,
  Phase06_Test05_SunKingdom,
  Phase06_Test06_CinematicLighting,
  Phase06_Test07_SupernaturalAwakening,
  Phase06_Test08_CharacterTurnaround,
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
      {/* Phase 0.6 Mandatory 8 Technical Tests */}
      <Composition id="Phase06-Test01-QueenAndKael" component={Phase06_Test01_QueenAndKael} durationInFrames={180} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test02-MaidEmotionalActing" component={Phase06_Test02_MaidEmotionalActing} durationInFrames={180} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test03-CommanderWalking" component={Phase06_Test03_CommanderWalking} durationInFrames={180} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test04-CharacterHandover" component={Phase06_Test04_CharacterHandover} durationInFrames={240} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test05-SunKingdom" component={Phase06_Test05_SunKingdom} durationInFrames={240} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test06-CinematicLighting" component={Phase06_Test06_CinematicLighting} durationInFrames={240} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test07-SupernaturalAwakening" component={Phase06_Test07_SupernaturalAwakening} durationInFrames={180} fps={30} width={720} height={1280} />
      <Composition id="Phase06-Test08-CharacterTurnaround" component={Phase06_Test08_CharacterTurnaround} durationInFrames={240} fps={30} width={720} height={1280} />

      {/* Preserved Legacy Phase 0.5 Compositions */}
      <Composition id="TechTest1-QueenHoldingKael" component={TechTest1_QueenHoldingKael} durationInFrames={150} fps={30} width={720} height={1280} />
      <Composition id="TechTest2-MaidHappinessToFear" component={TechTest2_MaidHappinessToFear} durationInFrames={150} fps={30} width={720} height={1280} />
      <Composition id="TechTest3-CommanderCorridor" component={TechTest3_CommanderCorridor} durationInFrames={150} fps={30} width={720} height={1280} />
      <Composition id="TechTest4-SunKingdomFlythrough" component={TechTest4_SunKingdomFlythrough} durationInFrames={240} fps={30} width={720} height={1280} />
      <Composition id="TechTest5-LightingComparison" component={TechTest5_LightingComparison} durationInFrames={240} fps={30} width={720} height={1280} />
      <Composition id="TechTest6-KaelSupernaturalShadow" component={TechTest6_KaelSupernaturalShadow} durationInFrames={150} fps={30} width={720} height={1280} />
    </>
  );
};

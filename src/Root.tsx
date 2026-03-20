import "./index.css";
import {Composition} from "remotion";
import {SchemaCloseReadingVideo} from "./templates/SchemaCloseReadingVideo";
import {hps01Chapter1SchemaV1} from "./data/hp_book1/chapter01";

export const RemotionRoot: React.FC = () => {
  const durationInFrames = Math.ceil(
    hps01Chapter1SchemaV1.audioTimeline.durationSec * 30,
  );

  return (
    <>
      <Composition
        id="CloseReadingVideo"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1SchemaV1,
        }}
      />
    </>
  );
};

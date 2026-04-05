import "./index.css";
import {Composition} from "remotion";
import {SchemaCloseReadingVideo} from "./templates/SchemaCloseReadingVideo";
import {
  hps01Chapter1Episode01,
  hps01Chapter1Episode02,
  hps01Chapter1Episode03,
  hps01Chapter1Episode04,
  hps01Chapter1Episode05,
  hps01Chapter1Episode07,
} from "./data/hp_book1/chapter01";

export const RemotionRoot: React.FC = () => {
  const episode01DurationInFrames = Math.ceil(
    hps01Chapter1Episode01.audioTimeline.durationSec * 30,
  );
  const episode02DurationInFrames = Math.ceil(
    hps01Chapter1Episode02.audioTimeline.durationSec * 30,
  );
  const episode03DurationInFrames = Math.ceil(
    hps01Chapter1Episode03.audioTimeline.durationSec * 30,
  );
  const episode04DurationInFrames = Math.ceil(
    hps01Chapter1Episode04.audioTimeline.durationSec * 30,
  );
  const episode05DurationInFrames = Math.ceil(
    hps01Chapter1Episode05.audioTimeline.durationSec * 30,
  );

  return (
    <>
      <Composition
        id="SchemaCloseReadingVideo-01"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={episode01DurationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode01,
        }}
      />
      <Composition
        id="SchemaCloseReadingVideo-02"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={episode02DurationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode02,
        }}
      />
      <Composition
        id="SchemaCloseReadingVideo-03"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={episode03DurationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode03,
        }}
      />
      <Composition
        id="SchemaCloseReadingVideo-04"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={episode04DurationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode04,
        }}
      />
      <Composition
        id="SchemaCloseReadingVideo-05"
        // @ts-expect-error Remotion typing issue with custom props
        component={SchemaCloseReadingVideo}
        durationInFrames={episode05DurationInFrames}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode05,
        }}
      />
      <Composition
        id="SchemaCloseReadingVideo-07"
        component={SchemaCloseReadingVideo}
        durationInFrames={Math.ceil(
          (hps01Chapter1Episode07.audioTimeline.durationSec || 60) * 30,
        )}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          data: hps01Chapter1Episode07,
        }}
      />
    </>
  );
};

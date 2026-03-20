import { AbsoluteFill, Img, staticFile } from "remotion";

export const CoverPage: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* 背景图片 - 纸张纹理 */}
      <Img
        src={staticFile("paper-bg.png")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      
      {/* 章节标题 */}
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <h1
          style={{
            fontSize: 56,
            fontWeight: 700,
            color: "#5a4a3a",
            fontFamily: "Georgia, serif",
            margin: 0,
          }}
        >
          Chapter 1: The Boy Who Lived
        </h1>
      </div>

      {/* 右下角小魔女贴纸 */}
      <Img
        src={staticFile("witch-sticker.png")}
        style={{
          position: "absolute",
          bottom: 40,
          right: 20,
          width: 180,
          height: "auto",
        }}
      />
    </AbsoluteFill>
  );
};

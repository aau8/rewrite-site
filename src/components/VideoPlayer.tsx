import { Video, VideoPlayer as Player, VideoSkin } from "@videojs/react/video";
import "@videojs/react/video/skin.css";

export function VideoPlayer({ src }: { src: string }) {
  return (
    <Player>
      <VideoSkin>
        <Video src={src} playsInline preload="metadata" />
      </VideoSkin>
    </Player>
  );
}

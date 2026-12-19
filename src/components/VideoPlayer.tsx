import { I18nProvider } from "@videojs/react/i18n";
import ru from "@videojs/react/i18n/locales/ru";
import { Video, VideoPlayer as Player, VideoSkin } from "@videojs/react/video";
import "@videojs/react/video/skin.css";

export function VideoPlayer({ src }: { src: string }) {
  return (
    <I18nProvider locale="ru" translations={ru}>
      <Player>
        <VideoSkin>
          <Video src={src} playsInline preload="metadata" data-analytics-video />
        </VideoSkin>
      </Player>
    </I18nProvider>
  );
}

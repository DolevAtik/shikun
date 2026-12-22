import { youtubeId } from "@/lib/video";

/**
 * The Director-General's video plays in place, inside the message card. Unlike
 * the video of the week it is the message itself, not a teaser for one, so it
 * does not hide behind a thumbnail and a modal.
 *
 * Nothing autoplays: Home is the first screen of the day, and a voice starting
 * on its own in an open-plan office is how people learn to mute the intranet.
 */
export function CeoVideo({ url, title }: { url: string; title: string }) {
  const youtube = youtubeId(url);

  if (youtube) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtube}?rel=0`}
          title={title}
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          className="size-full border-0"
        />
      </div>
    );
  }

  // `#t=0.1` makes Safari paint the first frame as a poster; without it iOS
  // shows a black box until play is pressed.
  const src = url.includes("#") ? url : `${url}#t=0.1`;

  return (
    <div className="overflow-hidden rounded-lg bg-black">
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        aria-label={title}
        className="mx-auto block max-h-[28rem] w-full object-contain"
      >
        <track kind="captions" />
      </video>
    </div>
  );
}

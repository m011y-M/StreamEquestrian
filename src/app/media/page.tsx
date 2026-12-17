import { getHeroPhotoFeed } from "@/lib/commons-photos";
import { getEquestrianVideos } from "@/lib/commons-videos";

export default async function MediaPage() {
  const [photoFeed, videos] = await Promise.all([
    getHeroPhotoFeed(),
    getEquestrianVideos(),
  ]);

  return (
    <>
      <h1>Media</h1>
      <p>Real equestrian photography and original-commons video footage.</p>
      <section className="panel">
        <h2>Featured photography</h2>
        <div className="cards">
          {photoFeed.slides.slice(0, 5).map((slide) => (
            <a className="card" href={slide.source} target="_blank" rel="noreferrer" key={slide.image}>
              <img src={slide.image} alt={slide.alt} />
              <strong>{slide.title}</strong>
              <small>{slide.photographer} · {slide.license}</small>
            </a>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Videos</h2>
        {videos.length === 0 && <p>No reusable Commons videos could be loaded. The photo feed remains available.</p>}
        {videos.map((video) => (
          <article className="video-card" key={video.videoUrl}>
            <video
              controls
              preload="metadata"
              poster={video.posterUrl || undefined}
              src={video.videoUrl}
              aria-label={video.title}
            />
            <h3>{video.title}</h3>
            {video.description && <p>{video.description}</p>}
            <p>
              <a href={video.sourceUrl} target="_blank" rel="noreferrer">Wikimedia Commons source</a>
              {" · "}
              <a href={video.licenseUrl} target="_blank" rel="noreferrer">{video.license}</a>
            </p>
          </article>
        ))}
      </section>
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import type { HeroSlide, PhotoFeedStatus } from "./hero-content";

export default function HeroSlideshow({ slides, status }: { slides: HeroSlide[]; status: PhotoFeedStatus }) {
  const [active, setActive] = useState(0);
  const [pointerInside, setPointerInside] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const slide = slides[active] ?? null;

  useEffect(() => {
    if (pointerInside || hasFocus || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [hasFocus, pointerInside, slides.length]);

  function showSlide(index: number) {
    setActive((index + slides.length) % slides.length);
  }

  return (
    <section
      className="hero hero-slideshow"
      aria-label="Featured equestrian photography"
      onPointerEnter={() => setPointerInside(true)}
      onPointerLeave={() => setPointerInside(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={() => setHasFocus(false)}
    >
      {slide ? (
        <>
          <img key={slide.image} className="hero-photo" src={slide.image} alt={slide.alt} />
          <div className="hero-shade" aria-hidden="true" />
          <button type="button" className="hero-edge hero-edge-left" onClick={() => showSlide(active - 1)} aria-label="Previous image">‹</button>
          <button type="button" className="hero-edge hero-edge-right" onClick={() => showSlide(active + 1)} aria-label="Next image">›</button>
          <div className="hero-content">
            <div className="hero-copy">
              <h1>{slide.title}</h1>
              <hr />
              <p>{slide.subtitle}</p>
              <Link href="/events" className="button"><Icon name="media" size={18} />Watch Live Events</Link>
              <p className="hero-feed-status">
                {status === "popular"
                  ? "Popular among recent Commons photos"
                  : status === "fallback"
                    ? "Curated equestrian preview"
                    : "Recently added Commons photos"}
              </p>
            </div>
            <div className="hero-controls" aria-label="Slideshow controls">
              <div className="hero-dots" aria-label={`Image ${active + 1} of ${slides.length}`}>
                {slides.map((item, index) => (
                  <button
                    type="button"
                    key={item.image}
                    className={index === active ? "active" : ""}
                    aria-label={`Show image ${index + 1}`}
                    aria-current={index === active ? "true" : undefined}
                    onClick={() => showSlide(index)}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="hero-credit">
            <span>Photo:</span>{" "}
            <a href={slide.source} target="_blank" rel="noreferrer">{slide.photographer} · Wikimedia Commons</a>
            {" · "}
            <a href={slide.licenseUrl} target="_blank" rel="noreferrer">{slide.license}</a>
            {" · cropped"}
          </div>
        </>
      ) : (
        <div className="hero-empty" role="status">
          <h1>Equestrian photos, from home</h1>
          <p>No recent, reusable photos could be verified in the United States or Argentina.</p>
        </div>
      )}
    </section>
  );
}

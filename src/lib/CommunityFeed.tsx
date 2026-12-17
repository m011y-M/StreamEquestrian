"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import { createCommunityPost, type CommunityActionResult } from "@/app/community/actions";

type FeedTab = "for-you" | "following" | "trending";

const fallbackImages = ["/hero-polo.jpg", "/hero-showjump.jpg", "/hero-eventing.jpg", "/hero.jpg"];

export default function CommunityFeed({
  initialPosts = [],
  images = fallbackImages,
}: {
  initialPosts?: string[];
  images?: string[];
}) {
  const [tab, setTab] = useState<FeedTab>("for-you");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [posts, setPosts] = useState<string[]>(initialPosts);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  async function publishPost(formData: FormData) {
    const result = await createCommunityPost(formData) as CommunityActionResult;
    setMessage(result.message);
    if (result.ok) {
      setDraft("");
      setDialogOpen(false);
    }
  }

  const tabImages = tab === "following"
    ? [...images.slice(2), ...images.slice(0, 2)]
    : tab === "trending"
      ? [...images.slice(1), ...images.slice(0, 1)]
      : images;
  const visibleImages = tabImages.length > 0 ? tabImages : fallbackImages;

  return (
    <section className="panel community-panel">
      <div className="row">
        <h2><Icon name="users" /> Community Feed</h2>
        <div className="tabs" aria-label="Community feed filters">
          {(["for-you", "following", "trending"] as FeedTab[]).map((value) => (
            <button
              type="button"
              key={value}
              className={tab === value ? "active" : ""}
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
            >
              {value === "for-you" ? "For You" : value === "following" ? "Following" : "Trending"}
            </button>
          ))}
        </div>
        <button type="button" className="button dark" onClick={() => setDialogOpen(true)}>
          <Icon name="plus" size={18} /> Create Post
        </button>
      </div>

      {posts.length > 0 && (
        <div className="local-posts" aria-label="Your posts">
          {posts.map((post, index) => <p key={`${post}-${index}`}>{post}</p>)}
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <div className="feed">
        {visibleImages.map((image, index) => (
          <img
            key={`${image}-${index}`}
            src={image}
            alt={`Real equestrian sport photography ${index + 1}`}
          />
        ))}
      </div>

      {dialogOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDialogOpen(false);
        }}>
          <dialog open aria-labelledby="create-post-title">
            <form action={publishPost}>
              <h2 id="create-post-title">Create a post</h2>
              <input type="hidden" name="disciplineSlug" value="" />
              <label htmlFor="post-text">Share with the community</label>
              <textarea
                id="post-text"
                name="body"
                maxLength={280}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="What are you riding, watching, or learning?"
              />
              <div className="dialog-actions">
                <span>{draft.length}/280</span>
                <button type="button" className="button" onClick={() => setDialogOpen(false)}>Cancel</button>
                <button type="submit" className="button dark" disabled={!draft.trim()}>Post</button>
              </div>
            </form>
          </dialog>
        </div>
      )}
    </section>
  );
}

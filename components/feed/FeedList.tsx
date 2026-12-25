"use client";

import { useEffect, useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import { useNewPost } from "@/components/feed/NewPostContext";
import { applyPostUpdates } from "@/utils/post-sync";
import type { PostViewModel } from "@/data/posts";

interface FeedListProps {
  initialPosts: PostViewModel[];
  initialHasMore: boolean;
  canEdit?: boolean;
  childId?: string;
}

export function FeedList({
  initialPosts,
  initialHasMore,
  canEdit = false,
  childId,
}: FeedListProps) {
  const [posts, setPosts] = useState<PostViewModel[]>(applyPostUpdates(initialPosts));
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const { publishRef } = useNewPost();

  // El post publicado se agrega al tope del feed (sin recargar).
  useEffect(() => {
    publishRef.current = (post: PostViewModel) => {
      setPosts((prev) => [post, ...prev]);
    };
    return () => {
      if (publishRef.current) publishRef.current = null;
    };
  }, [publishRef]);

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const response = await fetch(
        `/api/posts?limit=20&offset=${posts.length}${childId ? `&childId=${encodeURIComponent(childId)}` : ""}`,
      );
      const payload = (await response.json()) as {
        posts?: PostViewModel[];
        hasMore?: boolean;
      };
      if (payload.posts) {
        setPosts((prev) => [...prev, ...payload.posts!]);
        setHasMore(payload.hasMore ?? false);
      }
    } catch {
      // Sin retry automático; el botón queda disponible.
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          canEdit={canEdit}
          onUpdated={(updated) =>
            setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
          }
        />
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="mx-auto flex items-center gap-2 rounded-full border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-6 py-[10px] text-[14px] font-extrabold text-[#6E6359] disabled:opacity-60"
        >
          {loadingMore && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#6E6359] border-t-transparent" />
          )}
          Cargar más
        </button>
      )}
    </div>
  );
}

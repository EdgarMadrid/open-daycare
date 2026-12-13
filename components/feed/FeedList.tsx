"use client";

import { useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import { MOCK_POSTS, type MockPost } from "@/data/mock-posts";

export function FeedList() {
  const [posts, setPosts] = useState<MockPost[]>(MOCK_POSTS);

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

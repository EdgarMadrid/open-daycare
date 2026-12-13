"use client";

import { useEffect, useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import { useNewPost } from "@/components/feed/NewPostContext";
import { MOCK_KIDS } from "@/data/mock-kids";
import { MOCK_POSTS, buildMockPost, type MockPost, type NewPostInput } from "@/data/mock-posts";

const KIDS_BY_ID: Record<string, (typeof MOCK_KIDS)[number]> = Object.fromEntries(
  MOCK_KIDS.map((kid) => [kid.id, kid]),
);

export function FeedList() {
  const [posts, setPosts] = useState<MockPost[]>(MOCK_POSTS);
  const { registerPublish } = useNewPost();

  useEffect(
    () =>
      registerPublish((input: NewPostInput) => {
        setPosts((prev) => [buildMockPost(input, KIDS_BY_ID), ...prev]);
      }),
    [registerPublish],
  );

  return (
    <div className="flex flex-col gap-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

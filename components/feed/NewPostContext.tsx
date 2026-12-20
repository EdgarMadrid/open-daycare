"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { NewPostModal } from "@/components/feed/NewPostModal";
import type { PostViewModel } from "@/data/posts";

interface NewPostContextValue {
  open: boolean;
  openModal: () => void;
  closeModal: () => void;
  publishRef: React.RefObject<((post: PostViewModel) => void) | null>;
}

const NewPostContext = createContext<NewPostContextValue | null>(null);

export function useNewPost(): NewPostContextValue {
  const context = useContext(NewPostContext);
  if (!context) {
    throw new Error("useNewPost must be used within NewPostProvider");
  }
  return context;
}

interface NewPostProviderProps {
  children: ReactNode;
}

export function NewPostProvider({ children }: NewPostProviderProps) {
  const [open, setOpen] = useState(false);
  const publishRef = useRef<((post: PostViewModel) => void) | null>(null);
  const openModal = useCallback(() => setOpen(true), []);
  const closeModal = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ open, openModal, closeModal, publishRef }), [
    open,
    openModal,
    closeModal,
    publishRef,
  ]);

  return (
    <NewPostContext.Provider value={value}>
      {children}
      {open && <NewPostModal />}
    </NewPostContext.Provider>
  );
}

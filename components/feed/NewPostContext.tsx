"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { NewPostModal } from "@/components/feed/NewPostModal";
import type { NewPostInput } from "@/data/mock-posts";

interface NewPostContextValue {
  open: boolean;
  openModal: () => void;
  closeModal: () => void;
  registerPublish: (publish: (input: NewPostInput) => void) => () => void;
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
  const publishRef = useRef<((input: NewPostInput) => void) | null>(null);
  const openModal = useCallback(() => setOpen(true), []);
  const closeModal = useCallback(() => setOpen(false), []);

  // FeedList (u otra página) registra el handler que consume el post publicado.
  const registerPublish = useCallback(
    (publish: (input: NewPostInput) => void) => {
      publishRef.current = publish;
      return () => {
        if (publishRef.current === publish) publishRef.current = null;
      };
    },
    [],
  );

  const handlePublish = useCallback(
    (input: NewPostInput) => {
      publishRef.current?.(input);
      setOpen(false);
    },
    [],
  );

  return (
    <NewPostContext.Provider
      value={{ open, openModal, closeModal, registerPublish }}
    >
      {children}
      {open && <NewPostModal onSubmit={handlePublish} />}
    </NewPostContext.Provider>
  );
}

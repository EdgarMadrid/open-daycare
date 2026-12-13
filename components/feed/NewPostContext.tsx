"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { NewPostModal } from "@/components/feed/NewPostModal";

interface NewPostContextValue {
  open: boolean;
  openModal: () => void;
  closeModal: () => void;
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
  const openModal = useCallback(() => setOpen(true), []);
  const closeModal = useCallback(() => setOpen(false), []);

  return (
    <NewPostContext.Provider value={{ open, openModal, closeModal }}>
      {children}
      {open && <NewPostModal onSubmit={closeModal} />}
    </NewPostContext.Provider>
  );
}

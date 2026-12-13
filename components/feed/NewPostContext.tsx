"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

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
      {open && <NewPostModalPlaceholder />}
    </NewPostContext.Provider>
  );
}

// Placeholder: reemplazado por NewPostModal en el Paso 5.
function NewPostModalPlaceholder() {
  const { closeModal } = useNewPost();
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6"
      onClick={closeModal}
    >
      <div className="mt-10 w-full max-w-[580px] rounded-[24px] border border-[#ECE0D0] bg-[#FBF4EC] p-6">
        modal placeholder
      </div>
    </div>
  );
}

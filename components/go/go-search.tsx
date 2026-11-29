"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";
import { DalatSearch } from "@/components/search/dalat-search";

export function GoSearch({
  placeholder,
  closeLabel,
  rentalsLabel,
}: {
  placeholder: string;
  closeLabel: string;
  rentalsLabel: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="flex h-11 w-full items-center gap-2 rounded-full bg-white px-4 text-left text-[15px] text-neutral-500 shadow-sm active:scale-[0.99]"
        >
          <Search className="size-5 shrink-0 text-[#d71920]" aria-hidden="true" />
          <span className="truncate">{placeholder}</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-0 z-[101] mx-auto max-h-[100dvh] w-full max-w-2xl overflow-y-auto overscroll-y-contain px-3 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
        >
          <Dialog.Title className="sr-only">{placeholder}</Dialog.Title>
          <DalatSearch
            rentalsLabel={rentalsLabel}
            onNavigate={() => setOpen(false)}
            endAction={
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label={closeLabel}
                  className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </Dialog.Close>
            }
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

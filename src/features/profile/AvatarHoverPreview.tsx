import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Avatar, type AvatarProps } from "@/features/profile/Avatar";

const HOVER_OPEN_DELAY = 120;
const HOVER_CLOSE_DELAY = 120;

export function AvatarHoverPreview(props: AvatarProps) {
  const [open, setOpen] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (openTimer.current !== null) clearTimeout(openTimer.current);
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    },
    [],
  );

  function handlePointerEnter(event: ReactPointerEvent<HTMLSpanElement>) {
    if (event.pointerType === "touch") return;
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    if (open) return;
    if (openTimer.current !== null) clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      setOpen(true);
    }, HOVER_OPEN_DELAY);
  }

  function handlePointerLeave() {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (!open) return;
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setOpen(false);
    }, HOVER_CLOSE_DELAY);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <span
          className="block h-full w-full"
          data-testid="avatar-hover-trigger"
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
        >
          <Avatar {...props} />
        </span>
      </PopoverAnchor>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        collisionPadding={8}
        role="presentation"
        aria-hidden="true"
        className="pointer-events-none w-auto rounded-2xl border border-border/70 bg-popover/95 p-2 shadow-xl backdrop-blur"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div
          className="avatar-preview-float h-40 w-40 sm:h-48 sm:w-48"
          data-testid="avatar-hover-preview"
        >
          <Avatar {...props} />
        </div>
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
}

const HANDLE_SELECTOR = "[data-drag-scroll-handle]";

export default function DragScrollContainer({ children, className = "" }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const dragState = useRef({
    active: false,
    startX: 0,
    startLeft: 0,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);

  const endDrag = useCallback(() => {
    dragState.current.active = false;
    setDragging(false);
    cleanupRef.current?.();
    cleanupRef.current = null;
    setTimeout(() => {
      dragState.current.moved = false;
    }, 0);
  }, []);

  useEffect(() => () => cleanupRef.current?.(), []);

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (!target.closest(HANDLE_SELECTOR)) return;

    const element = scrollRef.current;
    if (!element) return;

    dragState.current = {
      active: true,
      startX: event.clientX,
      startLeft: element.scrollLeft,
      moved: false,
    };
    setDragging(true);
    event.preventDefault();

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!dragState.current.active) return;
      const dx = moveEvent.clientX - dragState.current.startX;
      if (Math.abs(dx) > 3) {
        dragState.current.moved = true;
      }
      element.scrollLeft = dragState.current.startLeft - dx;
    };
    const handleMouseUp = () => endDrag();

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    cleanupRef.current = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    dragState.current.moved = false;
  };

  return (
    <div
      ref={scrollRef}
      onMouseDown={handleMouseDown}
      onClickCapture={handleClickCapture}
      className={`w-full overflow-auto ${dragging ? "cursor-grabbing select-none" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

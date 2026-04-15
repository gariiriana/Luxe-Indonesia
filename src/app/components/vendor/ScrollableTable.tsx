import { useState, useRef, useEffect, useCallback, type ReactNode } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";

// Inject keyframe animation for horizontal bounce
const BOUNCE_X_STYLE = `
@keyframes bounceX {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(4px); }
}
.anim-bounce-x { animation: bounceX 1s ease-in-out infinite; }
`;

interface ScrollableTableProps {
  title: string;
  scrollHint: string;
  lang: string;
  isEmpty: boolean;
  emptyIcon: ReactNode;
  emptyText: string;
  children: ReactNode;
}

export function ScrollableTable({
  title,
  scrollHint,
  lang,
  isEmpty,
  emptyIcon,
  emptyText,
  children,
}: ScrollableTableProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(true);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, children]);

  // Auto-dismiss swipe hint after first scroll or 5 seconds
  useEffect(() => {
    if (!showSwipeHint) return;
    const timer = setTimeout(() => setShowSwipeHint(false), 5000);
    return () => clearTimeout(timer);
  }, [showSwipeHint]);

  useEffect(() => {
    if (canScrollLeft && showSwipeHint) setShowSwipeHint(false);
  }, [canScrollLeft, showSwipeHint]);

  const scrollBy = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  if (isEmpty) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100">
          <p className="text-sm text-gray-700">{title}</p>
        </div>
        <div className="py-16 flex flex-col items-center gap-3">
          {emptyIcon}
          <p className="text-sm text-gray-400">{emptyText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <style>{BOUNCE_X_STYLE}</style>
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-gray-100">
        <p className="text-sm text-gray-700">{title}</p>
        {/* Mobile scroll hint - always visible on small screens when scrollable */}
        <div className="sm:hidden mt-1.5">
          {canScrollRight && showSwipeHint ? (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 animate-pulse">
              <div className="flex items-center gap-1 text-amber-700">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="shrink-0">
                  <path d="M7 4L5 10H2L6 16H14L18 10H15L13 4H7Z" fill="currentColor" opacity="0.15"/>
                  <path d="M10 6V14M10 14L7 11M10 14L13 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" transform="rotate(-90 10 10)"/>
                </svg>
                <span className="text-xs">
                  {lang === "id" ? "Geser ke kanan untuk data lengkap" : "Swipe right for full data"}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-600 anim-bounce-x shrink-0" />
            </div>
          ) : (
            <p className="text-[11px] text-gray-400">{scrollHint}</p>
          )}
        </div>
        <p className="hidden sm:block text-xs text-gray-400 mt-0.5">{scrollHint}</p>
      </div>

      {/* Table container with scroll indicators */}
      <div className="relative">
        {/* Left fade + arrow */}
        {canScrollLeft && (
          <>
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none sm:hidden" />
            <button
              onClick={() => scrollBy(-1)}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-white border border-gray-200 rounded-full shadow-md flex items-center justify-center sm:hidden active:scale-90 transition"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
          </>
        )}

        {/* Right fade + arrow */}
        {canScrollRight && (
          <>
            <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-white via-white/80 to-transparent z-10 pointer-events-none sm:hidden" />
            <button
              onClick={() => scrollBy(1)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-amber-500 rounded-full shadow-md flex items-center justify-center sm:hidden active:scale-90 transition animate-pulse"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </>
        )}

        {/* Scrollable area */}
        <div
          ref={scrollRef}
          className="overflow-x-auto scrollbar-none"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {children}
        </div>

        {/* Bottom scroll progress bar — mobile only */}
        <ScrollProgressBar scrollRef={scrollRef} canScroll={canScrollLeft || canScrollRight} />
      </div>
    </div>
  );
}

/** Thin progress bar showing how much content is scrolled */
function ScrollProgressBar({
  scrollRef,
  canScroll,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  canScroll: boolean;
}) {
  const [progress, setProgress] = useState(0);
  const [thumbWidth, setThumbWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = el;
      if (scrollWidth <= clientWidth) {
        setProgress(0);
        setThumbWidth(0);
        return;
      }
      const ratio = clientWidth / scrollWidth;
      setThumbWidth(Math.max(ratio * 100, 20));
      setProgress((scrollLeft / (scrollWidth - clientWidth)) * (100 - Math.max(ratio * 100, 20)));
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [scrollRef]);

  if (!canScroll) return null;

  return (
    <div className="sm:hidden px-4 py-2.5 border-t border-gray-50">
      <div className="h-1 bg-gray-100 rounded-full overflow-hidden relative">
        <div
          className="absolute top-0 h-full bg-amber-400 rounded-full transition-all duration-150"
          style={{ width: `${thumbWidth}%`, left: `${progress}%` }}
        />
      </div>
      <p className="text-[10px] text-gray-300 text-center mt-1.5">
        {canScroll ? "< scroll >" : ""}
      </p>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Link } from "wouter";
import { LifeBuoy } from "lucide-react";
import { getSupabaseClient, hasSupabaseConfig } from "@/lib/supabase/client";

type LauncherPosition = { left: number; top: number };

export default function TechnicalSupportLauncher() {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<LauncherPosition | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setVisible(false);
      return;
    }
    let alive = true;
    const db = getSupabaseClient() as any;
    const check = async () => {
      try {
        const { data: { user } } = await db.auth.getUser();
        if (!user) {
          if (alive) setVisible(false);
          return;
        }
        const { data } = await db.from("school_memberships")
          .select("school_id").eq("user_id", user.id).eq("status", "active").limit(1);
        if (alive) setVisible(Boolean(data?.length));
      } catch {
        if (alive) setVisible(false);
      }
    };
    void check();
    const { data: { subscription } } = db.auth.onAuthStateChange(() => {
      window.setTimeout(() => { if (alive) void check(); }, 0);
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  // Restore a valid position for this browser tab only.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("resa-report-issue-position");
      if (!saved) return;
      const parsed = JSON.parse(saved) as { left?: unknown; top?: unknown };
      if (typeof parsed.left !== "number" || !Number.isFinite(parsed.left) ||
          typeof parsed.top !== "number" || !Number.isFinite(parsed.top)) return;
      const width = linkRef.current?.offsetWidth ?? 130;
      const height = linkRef.current?.offsetHeight ?? 44;
      setPosition({
        left: Math.max(8, Math.min(window.innerWidth - width - 8, parsed.left)),
        top: Math.max(8, Math.min(window.innerHeight - height - 8, parsed.top)),
      });
    } catch {
      // Storage may be unavailable; the default bottom-left placement remains.
    }
  }, []);

  useEffect(() => {
    if (!position) return;
    try {
      sessionStorage.setItem("resa-report-issue-position", JSON.stringify(position));
    } catch {
      // Dragging remains available without browser storage.
    }
  }, [position]);

  useEffect(() => {
    const clampToViewport = () => {
      const element = linkRef.current;
      if (!element) return;
      const width = element.offsetWidth || 130;
      const height = element.offsetHeight || 44;
      setPosition(current => current ? ({
        left: Math.max(8, Math.min(window.innerWidth - width - 8, current.left)),
        top: Math.max(8, Math.min(window.innerHeight - height - 8, current.top)),
      }) : null);
    };
    window.addEventListener("resize", clampToViewport);
    return () => window.removeEventListener("resize", clampToViewport);
  }, []);

  function startDrag(event: ReactPointerEvent<HTMLAnchorElement>) {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLAnchorElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (Math.hypot(dx, dy) > 7) current.moved = true;
    if (!current.moved) return;

    const element = event.currentTarget;
    const width = element.offsetWidth || 130;
    const height = element.offsetHeight || 44;
    setPosition({
      left: Math.max(8, Math.min(window.innerWidth - width - 8, event.clientX - current.offsetX)),
      top: Math.max(8, Math.min(window.innerHeight - height - 8, event.clientY - current.offsetY)),
    });
  }

  function endDrag(event: ReactPointerEvent<HTMLAnchorElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    suppressClickRef.current = current.moved;
    dragRef.current = null;
  }

  if (!visible) return null;

  return (
    <Link
      ref={linkRef}
      href="/technical-support"
      aria-label="Report an issue or request maintenance"
      title="Press and drag to move; tap to report an issue"
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onClick={event => {
        if (suppressClickRef.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }
      }}
      className="fixed z-[80] inline-flex touch-none select-none cursor-grab active:cursor-grabbing items-center gap-2 rounded-full border border-emerald-700 bg-white px-4 py-3 text-sm font-extrabold text-emerald-950 shadow-xl transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      style={position
        ? { left: position.left, top: position.top }
        : { bottom: 20, left: 16 }}
    >
      <LifeBuoy size={18} aria-hidden="true" />
      <span className="hidden sm:inline">Technical Support</span>
      <span className="sm:hidden">Report issue</span>
    </Link>
  );
}

"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Orden plegable. Se abre sola cuando se llega con su enlace (#o-…). */
export function OrderDetails({ id, open, children }: { id: string; open?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const reveal = () => {
      if (ref.current && window.location.hash === "#" + id) {
        ref.current.open = true;
        ref.current.scrollIntoView({ block: "start" });
      }
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [id]);
  return <details ref={ref} id={id} open={open} className="order">{children}</details>;
}


"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) {
      return;
    }

    lastPath.current = pathname;

    void trackEvent("page_view", pathname);
  }, [pathname]);

  return null;
}

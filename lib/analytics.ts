
"use client";

import { supabase, ADMIN_EMAIL } from "@/lib/supabase";

export type AnalyticsEvent =
  | "page_view"
  | "product_view";

function getVisitorId(): string {
  const storageKey = "auraform_visitor_id";

  let visitorId = localStorage.getItem(storageKey);

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem(storageKey, visitorId);
  }

  return visitorId;
}

export async function trackEvent(
  eventType: AnalyticsEvent,
  path: string,
  collectionId?: string
) {
  try {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;

    if (
      user?.email?.toLowerCase() ===
      ADMIN_EMAIL.toLowerCase()
    ) {
      return;
    }

    const visitorId = getVisitorId();

    const { error } = await supabase
      .from("site_events")
      .insert({
        visitor_id: visitorId,
        event_type: eventType,
        path: path.slice(0, 500),
        collection_id: collectionId ?? null,
      });

    if (error) {
      console.error("Analytics tracking error:", error);
    }
  } catch (error) {
    console.error("Analytics error:", error);
  }
      }

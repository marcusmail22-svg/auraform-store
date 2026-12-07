

import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin";

export const dynamic = "force-dynamic";

const PERIOD_DAYS = 30;
const PAGE_SIZE = 1000;

type EventRecord = {
  visitor_id: string;
  event_type: "page_view" | "product_view";
  path: string;
  collection_id: string | null;
  created_at: string;
};

type PurchaseRecord = {
  id: string;
  collection_id: string;
  created_at: string;
};

export async function GET(request: Request) {
  try {
    const auth = await verifyAdminRequest(request);

    if (!auth) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { supabase } = auth;

    const now = new Date();
    const startDate = new Date(now);

    startDate.setDate(startDate.getDate() - PERIOD_DAYS);

    const startISO = startDate.toISOString();

    const events: EventRecord[] = [];

    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      const { data, error } = await supabase
        .from("site_events")
        .select(
          "visitor_id, event_type, path, collection_id, created_at"
        )
        .gte("created_at", startISO)
        .order("created_at", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);

      if (error) {
        throw error;
      }

      const batch = (data ?? []) as EventRecord[];

      events.push(...batch);

      hasMore = batch.length === PAGE_SIZE;
      offset += PAGE_SIZE;
    }

    const { data: purchaseData, error: purchaseError } =
      await supabase
        .from("purchases")
        .select("id, collection_id, created_at")
        .gte("created_at", startISO);

    if (purchaseError) {
      throw purchaseError;
    }

    const purchases = (purchaseData ?? []) as PurchaseRecord[];

    const { data: collectionData, error: collectionError } =
      await supabase
        .from("collections")
        .select("id, title");

    if (collectionError) {
      throw collectionError;
    }

    const collectionTitles = new Map<string, string>();

    for (const collection of collectionData ?? []) {
      collectionTitles.set(collection.id, collection.title);
    }

    const uniqueVisitors = new Set<string>();

    let pageViews = 0;
    let productViews = 0;

    const productViewCounts = new Map<
      string,
      { id: string; title: string; views: number }
    >();

    const dailyActivity = new Map<
      string,
      {
        date: string;
        visitors: Set<string>;
        pageViews: number;
        productViews: number;
      }
    >();

    for (const event of events) {
      const date = new Date(event.created_at)
        .toISOString()
        .slice(0, 10);

      uniqueVisitors.add(event.visitor_id);

      if (!dailyActivity.has(date)) {
        dailyActivity.set(date, {
          date,
          visitors: new Set<string>(),
          pageViews: 0,
          productViews: 0,
        });
      }

      const daily = dailyActivity.get(date)!;
      daily.visitors.add(event.visitor_id);

      if (event.event_type === "page_view") {
        pageViews += 1;
        daily.pageViews += 1;
      }

      if (event.event_type === "product_view") {
        productViews += 1;
        daily.productViews += 1;

        if (event.collection_id) {
          const current = productViewCounts.get(
            event.collection_id
          );

          if (current) {
            current.views += 1;
          } else {
            productViewCounts.set(event.collection_id, {
              id: event.collection_id,
              title:
                collectionTitles.get(event.collection_id) ??
                "Unknown product",
              views: 1,
            });
          }
        }
      }
    }

    const daily = Array.from(dailyActivity.values())
      .map((item) => ({
        date: item.date,
        visitors: item.visitors.size,
        pageViews: item.pageViews,
        productViews: item.productViews,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topProducts = Array.from(productViewCounts.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    return NextResponse.json({
      periodDays: PERIOD_DAYS,
      generatedAt: now.toISOString(),

      overview: {
        uniqueVisitors: uniqueVisitors.size,
        pageViews,
        productViews,
        recordedPurchases: purchases.length,

        // Revenue will be added after verified payment integration.
        revenue: null,
      },

      dailyActivity: daily,
      topProducts,

      paymentAnalytics: {
        available: false,
        message:
          "Verified revenue analytics will be available after payment integration.",
      },
    });
  } catch (error) {
    console.error("Admin analytics error:", error);

    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}

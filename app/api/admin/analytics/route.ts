
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin";

export const dynamic = "force-dynamic";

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

type ActivityRecord = {
  visitors: Set<string>;
  pageViews: number;
  productViews: number;
  purchases: number;
};

async function fetchAllRows(
  supabase: any,
  table: string,
  columns: string,
  startDate: string | null
) {
  const allRows: any[] = [];
  let offset = 0;

  while (true) {
    let query = supabase
      .from(table)
      .select(columns);

    if (startDate) {
      query = query.gte("created_at", startDate);
    }

    const { data, error } = await query
      .order("created_at", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw error;
    }

    const batch = data ?? [];
    allRows.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;
  }

  return allRows;
}

function getDateKey(value: string) {
  return new Date(value).toISOString().slice(0, 10);
}

function getMonthKey(value: string) {
  return value.slice(0, 7);
}

function getYearKey(value: string) {
  return value.slice(0, 4);
}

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

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") ?? "all";

    const allowedPeriods = ["all", "30", "90", "365"];

    if (!allowedPeriods.includes(period)) {
      return NextResponse.json(
        { error: "Invalid analytics period." },
        { status: 400 }
      );
    }

    let startDate: string | null = null;

    if (period !== "all") {
      const days = Number(period);
      const start = new Date(now);

      start.setDate(start.getDate() - days);
      startDate = start.toISOString();
    }

    const [eventData, purchaseData, collectionData] =
      await Promise.all([
        fetchAllRows(
          supabase,
          "site_events",
          "visitor_id, event_type, path, collection_id, created_at",
          startDate
        ),
        fetchAllRows(
          supabase,
          "purchases",
          "id, collection_id, created_at",
          startDate
        ),
        supabase
          .from("collections")
          .select("id, title"),
      ]);

    if (collectionData.error) {
      throw collectionData.error;
    }

    const events = eventData as EventRecord[];
    const purchases = purchaseData as PurchaseRecord[];

    const collectionTitles = new Map<string, string>();

    for (const item of collectionData.data ?? []) {
      collectionTitles.set(item.id, item.title);
    }

    const uniqueVisitors = new Set<string>();

    const dailyActivity = new Map<string, ActivityRecord>();
    const monthlyActivity = new Map<string, ActivityRecord>();
    const yearlyActivity = new Map<string, ActivityRecord>();

    const productStats = new Map<
      string,
      {
        id: string;
        title: string;
        views: number;
        recordedPurchases: number;
      }
    >();

    let pageViews = 0;
    let productViews = 0;

    function getActivity(
      map: Map<string, ActivityRecord>,
      key: string
    ) {
      if (!map.has(key)) {
        map.set(key, {
          visitors: new Set<string>(),
          pageViews: 0,
          productViews: 0,
          purchases: 0,
        });
      }

      return map.get(key)!;
    }

    for (const event of events) {
      const date = getDateKey(event.created_at);
      const month = getMonthKey(date);
      const year = getYearKey(date);

      uniqueVisitors.add(event.visitor_id);

      const daily = getActivity(dailyActivity, date);
      const monthly = getActivity(monthlyActivity, month);
      const yearly = getActivity(yearlyActivity, year);

      daily.visitors.add(event.visitor_id);
      monthly.visitors.add(event.visitor_id);
      yearly.visitors.add(event.visitor_id);

      if (event.event_type === "page_view") {
        pageViews++;

        daily.pageViews++;
        monthly.pageViews++;
        yearly.pageViews++;
      }

      if (event.event_type === "product_view") {
        productViews++;

        daily.productViews++;
        monthly.productViews++;
        yearly.productViews++;

        if (event.collection_id) {
          const current = productStats.get(event.collection_id);

          if (current) {
            current.views++;
          } else {
            productStats.set(event.collection_id, {
              id: event.collection_id,
              title:
                collectionTitles.get(event.collection_id) ??
                "Unknown product",
              views: 1,
              recordedPurchases: 0,
            });
          }
        }
      }
    }

    for (const purchase of purchases) {
      const date = getDateKey(purchase.created_at);
      const month = getMonthKey(date);
      const year = getYearKey(date);

      getActivity(dailyActivity, date).purchases++;
      getActivity(monthlyActivity, month).purchases++;
      getActivity(yearlyActivity, year).purchases++;

      if (purchase.collection_id) {
        const current = productStats.get(purchase.collection_id);

        if (current) {
          current.recordedPurchases++;
        } else {
          productStats.set(purchase.collection_id, {
            id: purchase.collection_id,
            title:
              collectionTitles.get(purchase.collection_id) ??
              "Unknown product",
            views: 0,
            recordedPurchases: 1,
          });
        }
      }
    }

    function formatActivity(
      map: Map<string, ActivityRecord>
    ) {
      return Array.from(map.entries())
        .map(([date, item]) => ({
          date,
          visitors: item.visitors.size,
          pageViews: item.pageViews,
          productViews: item.productViews,
          recordedPurchases: item.purchases,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
    }

    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 20);

    const oldestEvent = events.length
      ? events.reduce((oldest, event) =>
          event.created_at < oldest
            ? event.created_at
            : oldest,
          events[0].created_at
        )
      : null;

    const recordedPurchases = purchases.length;

    const estimatedConversionRate =
      uniqueVisitors.size > 0
        ? Number(
            (
              (recordedPurchases / uniqueVisitors.size) *
              100
            ).toFixed(2)
          )
        : 0;

    return NextResponse.json({
      period,
      generatedAt: now.toISOString(),

      tracking: {
        firstRecordedEvent: oldestEvent,
        totalRecordedEvents: events.length,
      },

      overview: {
        uniqueVisitors: uniqueVisitors.size,
        pageViews,
        productViews,
        recordedPurchases,
        estimatedConversionRate,

        revenue: null,
        averageOrderValue: null,
      },

      dailyActivity: formatActivity(dailyActivity),
      monthlyActivity: formatActivity(monthlyActivity),
      yearlyActivity: formatActivity(yearlyActivity),

      topProducts,

      paymentAnalytics: {
        available: false,
        message:
          "Verified revenue and average order value will be available after payment integration.",
      },

      dataNotes: {
        purchases:
          "These are existing purchase records, not independently verified payments.",
        visitors:
          "Unique visitors are identified using browser-local visitor IDs.",
        conversion:
          "This is an approximate recorded-purchase-to-visitor ratio.",
        history:
          "Analytics history begins when event tracking was deployed.",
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

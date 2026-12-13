
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const secretKey = process.env.SUPABASE_SECRET_KEY;

    if (!supabaseUrl || !publishableKey || !secretKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7);

    const authClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: authData, error: authError } =
      await authClient.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    const admin = createClient(supabaseUrl, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const now = new Date().toISOString();
    const userId = authData.user.id;

    const { data: subscriptions, error } = await admin
      .from("subscriptions")
      .select(
        "id, plan, billing_period, status, starts_at, ends_at"
      )
      .eq("user_id", userId)
      .eq("status", "active")
      .gt("ends_at", now)
      .order("starts_at", { ascending: true });

    if (error) {
      console.error("Subscription lookup failed:", error);

      return NextResponse.json(
        { error: "Unable to load subscription." },
        { status: 500 }
      );
    }

    const currentSubscription =
      subscriptions?.find(
        (item) => new Date(item.starts_at).getTime() <= Date.now()
      ) ?? null;

    const upcomingSubscriptions =
      subscriptions?.filter(
        (item) => new Date(item.starts_at).getTime() > Date.now()
      ) ?? [];

    return NextResponse.json(
      {
        success: true,
        currentPlan: currentSubscription?.plan ?? "free",
        currentSubscription,
        upcomingSubscriptions,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Subscription API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const PLAN_PRICES = {
  basic: {
    monthly: 2.99,
  },
  plus: {
    monthly: 4.99,
    yearly: 23.88,
  },
  premium: {
    monthly: 7.99,
    yearly: 47.88,
  },
} as const;

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const secretKey = process.env.SUPABASE_SECRET_KEY;
    const apiKey = process.env.NOWPAYMENTS_API_KEY;

    if (!supabaseUrl || !publishableKey || !secretKey || !apiKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    // Verify the customer's Supabase session.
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

    const user = authData.user;

    // Validate the requested subscription.
    const body = await request.json();
    const plan = body.plan;
    const billingPeriod = body.billingPeriod;

    if (
      typeof plan !== "string" ||
      !Object.prototype.hasOwnProperty.call(PLAN_PRICES, plan)
    ) {
      return NextResponse.json(
        { error: "Invalid subscription plan." },
        { status: 400 }
      );
    }

    const selectedPlan =
      PLAN_PRICES[plan as keyof typeof PLAN_PRICES];

    if (
      typeof billingPeriod !== "string" ||
      !Object.prototype.hasOwnProperty.call(
        selectedPlan,
        billingPeriod
      )
    ) {
      return NextResponse.json(
        { error: "Invalid billing period." },
        { status: 400 }
      );
    }

    const amount =
      selectedPlan[
        billingPeriod as keyof typeof selectedPlan
      ];

    // Server-side database client.
    const adminClient = createClient(
      supabaseUrl,
      secretKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // Create a pending transaction before requesting an invoice.
    const { data: transaction, error: insertError } =
      await adminClient
        .from("payment_transactions")
        .insert({
          user_id: user.id,
          plan,
          billing_period: billingPeriod,
          expected_amount: amount,
          currency: "USD",
          pay_currency: "usdttrc20",
          payment_status: "created",
        })
        .select("id, order_id")
        .single();

    if (insertError || !transaction) {
      console.error("Transaction insert failed:", insertError);

      return NextResponse.json(
        { error: "Unable to create payment record." },
        { status: 500 }
      );
    }

    // Create the NOWPayments invoice.
    const invoiceResponse = await fetch(
      "https://api.nowpayments.io/v1/invoice",
      {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          price_amount: amount,
          price_currency: "usd",
          pay_currency: "usdttrc20",
          order_id: transaction.order_id,
          order_description: `AURAFORM ${plan} ${billingPeriod} subscription`,
          ipn_callback_url:
            "https://auraform-store.vercel.app/api/payments/ipn",
          success_url:
            "https://auraform-store.vercel.app/payment/success",
          cancel_url:
            "https://auraform-store.vercel.app/payment/cancel",
        }),
      }
    );

    const invoice = await invoiceResponse.json();

    if (
      !invoiceResponse.ok ||
      !invoice.id ||
      !invoice.invoice_url
    ) {
      console.error("NOWPayments invoice error:", invoice);

      await adminClient
        .from("payment_transactions")
        .update({ payment_status: "failed" })
        .eq("id", transaction.id);

      return NextResponse.json(
        { error: "Unable to create payment invoice." },
        { status: 502 }
      );
    }

    // Save invoice information.
    const { error: updateError } = await adminClient
      .from("payment_transactions")
      .update({
        invoice_id: String(invoice.id),
        invoice_url: invoice.invoice_url,
      })
      .eq("id", transaction.id);

    if (updateError) {
      console.error("Invoice save failed:", updateError);

      return NextResponse.json(
        { error: "Unable to save invoice information." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      invoiceUrl: invoice.invoice_url,
      transactionId: transaction.id,
    });
  } catch (error) {
    console.error("Payment creation error:", error);

    return NextResponse.json(
      { error: "An unexpected payment error occurred." },
      { status: 500 }
    );
  }
}

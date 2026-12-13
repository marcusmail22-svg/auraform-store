
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

type JsonObject = Record<string, unknown>;

function sortObject(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObject);
  }

  if (value !== null && typeof value === "object") {
    const source = value as JsonObject;
    const sorted: JsonObject = {};

    for (const key of Object.keys(source).sort()) {
      sorted[key] = sortObject(source[key]);
    }

    return sorted;
  }

  return value;
}

function verifySignature(
  body: unknown,
  signature: string,
  secret: string
): boolean {
  if (!/^[a-f0-9]{128}$/i.test(signature)) return false;

  const payload = JSON.stringify(sortObject(body));

  const expected = createHmac("sha512", secret)
    .update(payload)
    .digest("hex");

  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(signature, "hex")
  );
}

export async function POST(request: Request) {
  try {
    const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
    const apiKey = process.env.NOWPAYMENTS_API_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseSecret = process.env.SUPABASE_SECRET_KEY;

    if (!ipnSecret || !apiKey || !supabaseUrl || !supabaseSecret) {
      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500 }
      );
    }

    const signature = request.headers.get("x-nowpayments-sig");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature." },
        { status: 401 }
      );
    }

    const rawBody = await request.text();

    if (!rawBody || rawBody.length > 65536) {
      return NextResponse.json(
        { error: "Invalid notification body." },
        { status: 400 }
      );
    }

    let body: JsonObject;

    try {
      body = JSON.parse(rawBody) as JsonObject;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON." },
        { status: 400 }
      );
    }

    if (!verifySignature(body, signature, ipnSecret)) {
      return NextResponse.json(
        { error: "Invalid signature." },
        { status: 401 }
      );
    }

    const paymentId = String(body.payment_id ?? "");
    const orderId = String(body.order_id ?? "");

    if (!paymentId || !orderId) {
      return NextResponse.json(
        { error: "Missing payment identifiers." },
        { status: 400 }
      );
    }

    const admin = createClient(supabaseUrl, supabaseSecret, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: transaction, error: lookupError } = await admin
      .from("payment_transactions")
      .select("*")
      .eq("order_id", orderId)
      .single();

    if (lookupError || !transaction) {
      return NextResponse.json(
        { error: "Transaction not found." },
        { status: 404 }
      );
    }

    // Verify the payment directly with NOWPayments.
    const providerResponse = await fetch(
      `https://api.nowpayments.io/v1/payment/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!providerResponse.ok) {
      return NextResponse.json(
        { error: "Unable to verify payment with provider." },
        { status: 502 }
      );
    }

    const payment = await providerResponse.json();

    const verifiedPaymentId = String(payment.payment_id ?? "");
    const verifiedOrderId = String(payment.order_id ?? "");
    const verifiedStatus = String(payment.payment_status ?? "");

    if (
      verifiedPaymentId !== paymentId ||
      verifiedOrderId !== transaction.order_id ||
      String(payment.price_currency).toLowerCase() !== "usd" ||
      Math.abs(
        Number(payment.price_amount) -
        Number(transaction.expected_amount)
      ) > 0.001 ||
      String(payment.pay_currency).toLowerCase() !==
        String(transaction.pay_currency).toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Payment details do not match." },
        { status: 400 }
      );
    }

    if (
      transaction.invoice_id &&
      payment.invoice_id &&
      String(payment.invoice_id) !== String(transaction.invoice_id)
    ) {
      return NextResponse.json(
        { error: "Invoice mismatch." },
        { status: 400 }
      );
    }

    const allowedStatuses = [
      "waiting",
      "confirming",
      "confirmed",
      "sending",
      "spending",
      "partially_paid",
      "finished",
      "failed",
      "refunded",
      "expired",
    ];

    if (!allowedStatuses.includes(verifiedStatus)) {
      return NextResponse.json(
        { error: "Unknown payment status." },
        { status: 400 }
      );
    }

    // The database function handles duplicate notifications
    // and activates subscriptions atomically.
    const { error: activationError } = await admin.rpc(
      "process_nowpayments_payment",
      {
        p_order_id: transaction.order_id,
        p_payment_id: paymentId,
        p_payment_status: verifiedStatus,
        p_raw_ipn: body,
      }
    );

    if (activationError) {
      console.error("Payment processing failed:", activationError);

      return NextResponse.json(
        { error: "Payment processing failed." },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("NOWPayments IPN error:", error);

    return NextResponse.json(
      { error: "Unable to process notification." },
      { status: 500 }
    );
  }
}
               

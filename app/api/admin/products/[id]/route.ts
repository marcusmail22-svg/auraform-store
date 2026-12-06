
import { verifyAdminRequest } from "@/lib/admin";

type UpdatePayload = {
  title?: unknown;
  price?: unknown;
  seo_tags?: unknown;
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const result = await verifyAdminRequest(request);

    if (!result) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ) {
      return Response.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    let body: UpdatePayload;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const updates: {
      title?: string;
      price?: number;
      seo_tags?: string[];
    } = {};

    if ("title" in body) {
      if (
        typeof body.title !== "string" ||
        !body.title.trim()
      ) {
        return Response.json(
          { error: "Invalid product title" },
          { status: 400 }
        );
      }

      updates.title = body.title.trim();
    }

    if ("price" in body) {
      if (
        typeof body.price !== "number" ||
        !Number.isFinite(body.price) ||
        body.price < 0
      ) {
        return Response.json(
          { error: "Invalid product price" },
          { status: 400 }
        );
      }

      updates.price = body.price;
    }

    if ("seo_tags" in body) {
      if (
        !Array.isArray(body.seo_tags) ||
        !body.seo_tags.every(
          (tag) => typeof tag === "string"
        )
      ) {
        return Response.json(
          { error: "Invalid SEO keywords" },
          { status: 400 }
        );
      }

      updates.seo_tags = body.seo_tags
        .map((tag) => tag.trim())
        .filter(Boolean);
    }

    if (Object.keys(updates).length === 0) {
      return Response.json(
        { error: "No valid fields provided" },
        { status: 400 }
      );
    }

    const { data, error } = await result.supabase
      .from("collections")
      .update(updates)
      .eq("id", id)
      .select("id, title, price, seo_tags")
      .maybeSingle();

    if (error) {
      console.error("Product update error:", error);

      return Response.json(
        { error: "Failed to update product" },
        { status: 500 }
      );
    }

    if (!data) {
      return Response.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      product: data,
    });
  } catch (error) {
    console.error("Product update API error:", error);

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
  }

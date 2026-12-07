
import { verifyAdminRequest } from "@/lib/admin";

type UpdatePayload = {
  title?: unknown;
  price?: unknown;
  seo_tags?: unknown;
};

type ProductRecord = {
  id: string;
  title: string;
  preview_url: string | null;
  lockscreen_preview_url: string | null;
  mockup_preview_url: string | null;
  vault_path: string | null;
};

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );
}

function getPreviewPath(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = "/object/public/previews/";
    const index = parsed.pathname.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(
      parsed.pathname.slice(index + marker.length)
    );
  } catch {
    return null;
  }
}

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

    if (!isValidUUID(id)) {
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

export async function DELETE(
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

    if (!isValidUUID(id)) {
      return Response.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const { data: product, error: productError } =
      await result.supabase
        .from("collections")
        .select(
          "id, title, preview_url, lockscreen_preview_url, mockup_preview_url, vault_path"
        )
        .eq("id", id)
        .maybeSingle();

    if (productError) {
      console.error("Product lookup error:", productError);

      return Response.json(
        { error: "Failed to retrieve product" },
        { status: 500 }
      );
    }

    if (!product) {
      return Response.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    const productRecord = product as ProductRecord;

    // Preserve product names in purchase history.
    const { error: historyError } = await result.supabase
      .from("purchases")
      .update({
        product_title: productRecord.title,
      })
      .eq("collection_id", id)
      .is("product_title", null);

    if (historyError) {
      console.error("Purchase history preservation error:", historyError);

      return Response.json(
        { error: "Failed to preserve purchase history. Product was not deleted." },
        { status: 500 }
      );
    }

    const previewPaths = [
      productRecord.preview_url,
      productRecord.lockscreen_preview_url,
      productRecord.mockup_preview_url,
    ]
      .map(getPreviewPath)
      .filter((path): path is string => Boolean(path));

    const uniquePreviewPaths = [...new Set(previewPaths)];

    // Remove preview files from the existing previews bucket.
    if (uniquePreviewPaths.length > 0) {
      const { error: previewError } = await result.supabase.storage
        .from("previews")
        .remove(uniquePreviewPaths);

      if (previewError) {
        console.error("Preview deletion error:", previewError);

        return Response.json(
          { error: "Failed to delete preview files. Product record was preserved." },
          { status: 500 }
        );
      }
    }

    // Remove the master file from the existing valut-4K bucket.
    if (productRecord.vault_path) {
      const { error: masterError } = await result.supabase.storage
        .from("valut-4K")
        .remove([productRecord.vault_path]);

      if (masterError) {
        console.error("Master file deletion error:", masterError);

        return Response.json(
          { error: "Failed to delete the master file. Product record was preserved." },
          { status: 500 }
        );
      }
    }

    // Delete the catalog record only after storage cleanup.
    // purchases.collection_id uses ON DELETE SET NULL.
    const { data: deletedProduct, error: deleteError } =
      await result.supabase
        .from("collections")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

    if (deleteError || !deletedProduct) {
      console.error("Product deletion error:", deleteError);

      return Response.json(
        {
          error:
            "Files may have been deleted, but the product record could not be removed. Please review the product before retrying.",
        },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      message: "Product deleted. Purchase history has been preserved.",
      deleted_id: id,
    });
  } catch (error) {
    console.error("Product deletion API error:", error);

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
  

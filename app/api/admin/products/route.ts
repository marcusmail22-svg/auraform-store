
import { verifyAdminRequest } from "@/lib/admin";

export async function GET(request: Request) {
  try {
    const result = await verifyAdminRequest(request);

    if (!result) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { data, error } = await result.supabase
      .from("collections")
      .select(`
        id,
        title,
        description,
        price,
        style,
        color,
        device,
        preview_url,
        vault_path,
        created_at,
        slug,
        category,
        resolution,
        is_free,
        lockscreen_preview_url,
        mockup_preview_url
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Products fetch error:", error);

      return Response.json(
        { error: "Failed to fetch products" },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      products: data ?? [],
    });
  } catch (error) {
    console.error("Products API error:", error);

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
        }

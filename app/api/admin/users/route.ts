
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

    const url = new URL(request.url);

    const page = Math.max(
      1,
      Number.parseInt(url.searchParams.get("page") || "1", 10) || 1
    );

    const perPage = 50;

    const { data: authData, error: authError } =
      await result.supabase.auth.admin.listUsers({
        page,
        perPage,
      });

    if (authError) {
      console.error("Users fetch error:", authError);

      return Response.json(
        { error: "Failed to fetch users" },
        { status: 500 }
      );
    }

    const userIds = authData.users.map((user) => user.id);

    let purchases: {
      user_id: string;
      collection_id: string | null;
      user_email: string | null;
      product_title: string | null;
      created_at: string;
    }[] = [];

    if (userIds.length > 0) {
      const { data, error } = await result.supabase
        .from("purchases")
        .select(
          "user_id, collection_id, user_email, product_title, created_at"
        )
        .in("user_id", userIds)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Purchases fetch error:", error);

        return Response.json(
          { error: "Failed to fetch purchase records" },
          { status: 500 }
        );
      }

      purchases = data ?? [];
    }

    const productIds = [
      ...new Set(
        purchases
          .map((purchase) => purchase.collection_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    let products: { id: string; title: string }[] = [];

    if (productIds.length > 0) {
      const { data, error } = await result.supabase
        .from("collections")
        .select("id, title")
        .in("id", productIds);

      if (error) {
        console.error("Product names fetch error:", error);

        return Response.json(
          { error: "Failed to fetch purchased product names" },
          { status: 500 }
        );
      }

      products = data ?? [];
    }

    const productMap = new Map(
      products.map((product) => [product.id, product.title])
    );

    const users = authData.users.map((user) => {
      const userPurchases = purchases
        .filter((purchase) => purchase.user_id === user.id)
        .map((purchase) => ({
          product_id: purchase.collection_id,
          product_title:
            purchase.product_title ??
            (purchase.collection_id
              ? productMap.get(purchase.collection_id)
              : null) ??
            "Deleted product",
          purchased_at: purchase.created_at,
        }));

      const metadata = user.user_metadata ?? {};

      return {
        id: user.id,
        email: user.email ?? null,
        display_name:
          metadata.display_name ??
          metadata.full_name ??
          metadata.name ??
          null,
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at ?? null,
        purchase_count: userPurchases.length,
        purchases: userPurchases,
      };
    });

    return Response.json({
      success: true,
      page,
      per_page: perPage,
      total: authData.total ?? null,
      users,
    });
  } catch (error) {
    console.error("Users API error:", error);

    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
            }

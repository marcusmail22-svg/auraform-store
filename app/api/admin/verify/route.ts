
import { verifyAdminRequest } from "@/lib/admin";

export async function GET(request: Request) {
  try {
    const result = await verifyAdminRequest(request);

    if (!result) {
      return Response.json(
        { authorized: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    return Response.json({
      authorized: true,
    });
  } catch (error) {
    console.error("Admin verification failed:", error);

    return Response.json(
      { authorized: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

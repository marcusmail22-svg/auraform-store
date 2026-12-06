
import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://wpkhuelrsthezstptgku.supabase.co";
const ADMIN_EMAIL = "alieliyev011@gmail.com";

let adminClient: ReturnType<typeof createClient<any>> | null = null;

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  }

  if (!adminClient) {
    adminClient = createClient<any>(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}

export async function verifyAdminRequest(request: Request) {
  const authorization = request.headers.get("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);

  if (!token) {
    return null;
  }

  const supabase = getAdminClient();

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  if (data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    return null;
  }

  return {
    user: data.user,
    supabase,
  };
}

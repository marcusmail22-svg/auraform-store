import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://wpkhuelrsthezstptgku.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "Sb_publishable_VW23_sdnbvVsE5_9Xd0g4g_btZDkT2o";

export const supabase = createClient(supabaseUrl, supabaseKey);
export const ADMIN_EMAIL = "alieliyev011@gmail.com";

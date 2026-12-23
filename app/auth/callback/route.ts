import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    try {
      const supabase = await getServerSupabase();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const view =
          request.nextUrl.searchParams.get("view") === "old" ? "old" : "new";
        return NextResponse.redirect(
          new URL(`/dashboard/${view}`, request.url),
        );
      }
    } catch {
      // Return a non-sensitive error; never expose OAuth codes or tokens.
    }
  }
  return NextResponse.redirect(new URL("/?auth_error=1", request.url));
}

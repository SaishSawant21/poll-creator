import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "./auth-token";

export const withAuth = (handler) => {
  return async (req, context) => {
    try {
      let token = null;

      // 1. Try cookie first (web app)
      const cookieStore = await cookies();
      token = cookieStore.get("pollify_token")?.value;

      // 2. If no cookie, try Authorization header (mobile app)
      if (!token) {
        const authHeader = req.headers.get("authorization");
        if (authHeader && authHeader.startsWith("Bearer ")) {
          token = authHeader.replace("Bearer ", "");
        }
      }

      if (!token) {
        return NextResponse.json({ code: 401, message: "Unauthorized" }, { status: 401 });
      }

      const payload = await verifyToken(token);
      if (!payload || !payload.userId) {
        return NextResponse.json({ code: 401, message: "Invalid token" }, { status: 401 });
      }

      const enrichedContext = { ...context, userId: payload.userId };
      return await handler(req, enrichedContext);
    } catch (error) {
      console.error("Auth Middleware Error:", error);
      return NextResponse.json({ code: 500, message: "Internal server error" }, { status: 500 });
    }
  };
};
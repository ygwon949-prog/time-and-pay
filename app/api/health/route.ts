import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/constants/navigation";

export function GET() {
  return NextResponse.json({
    status: "ok",
    app: APP_CONFIG.name,
  });
}

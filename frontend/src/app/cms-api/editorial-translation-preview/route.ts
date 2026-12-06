import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CMS_COOKIE, backendUrl, forbiddenOrigin, isSameOrigin } from "@/lib/server/backend";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return forbiddenOrigin();
  const token = (await cookies()).get(CMS_COOKIE)?.value;
  if (!token) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const body = await request.text();
  if (body.length > 110_000) return NextResponse.json({ message: "Request is too large." }, { status: 413 });
  const upstream = await fetch(backendUrl("/api/v1/cms/editorial-translations/preview"), {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body, cache: "no-store",
  }).catch(() => null);
  if (!upstream) return NextResponse.json({ message: "تعذّر الاتصال بالخادم." }, { status: 502 });
  const response = new NextResponse(await upstream.text(), {
    status: upstream.status, headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
  if (upstream.status === 401) response.cookies.delete(CMS_COOKIE);
  return response;
}

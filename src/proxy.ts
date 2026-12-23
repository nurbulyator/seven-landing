import { contentPolicy } from "./site/lib/csp";
import { NextResponse, type NextRequest } from "next/server";
import { routeByDomain } from "./site/lib/domain-routing";
import { sectionOrigins, siteOrigin } from "./site/site-origin";

/** Sends each request to the site its domain belongs to; see `app/lib/domain-routing.ts`. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const route = routeByDomain(
    // nginx passes the visitor's Host through unchanged.
    { host: request.headers.get("host") ?? "", pathname, search },
    { main: siteOrigin, sections: sectionOrigins },
  );
  if (route.kind === "rewrite") {
    // A clone keeps the basePath, which `pathname` here is given without.
    const target = request.nextUrl.clone();
    target.pathname = route.path;
    return NextResponse.rewrite(target);
  }
  if (route.kind === "redirect") return NextResponse.redirect(route.url, route.permanent ? 308 : 307);
  if (process.env.NODE_ENV === "production" && /^\/(?:signin|(?:(?:ae|cz)\/)?admin)\/?$/.test(pathname)) {
    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const policy = contentPolicy(nonce);
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", policy);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("content-security-policy", policy);
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Pages only: the API, Next's own files and anything with an extension —
    // public images, fonts, the UAE PDFs under /ae/docs — are the same files on
    // every domain.
    "/((?!api/|_next/|.*\\.[^/]+$).*)",
    // …except these two, which each domain answers for itself.
    "/robots.txt",
    "/sitemap.xml",
  ],
};

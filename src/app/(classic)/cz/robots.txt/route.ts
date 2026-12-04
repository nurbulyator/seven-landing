import { sectionRobots } from "../../../../site/sections/sitemaps";

/** The Czech domain's `/robots.txt` (the proxy maps it here). */
export function GET() {
  return sectionRobots("cz");
}

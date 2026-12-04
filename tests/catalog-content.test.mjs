import assert from "node:assert/strict";
import test from "node:test";
import { catalogSolutions } from "../src/site/catalog-content.js";

test("keeps every source product and service in the new solutions catalogue", () => {
  assert.equal(catalogSolutions.length, 16);
  for (const slug of ["it-service-management", "vds-vps", "hardware-and-software", "sh300-qct", "smart-batyr", "cofs", "erp-budget", "rfid-control", "smartcommand"]) {
    assert.ok(catalogSolutions.some((entry) => entry.slug === slug));
  }
});

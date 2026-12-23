import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { contactsFromSettings, defaultContacts, isEmailAddress, isPhoneNumber, isPrivacyUrl, mailtoHref, phoneHref } from "../src/site/lib/site-contacts.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the site shows the contacts the CMS settings hold", () => {
  assert.deepEqual(
    contactsFromSettings({ contact_email: "hello@7hills.kz", contact_phone: "+7 (727) 100-20-30", support_email: "help@7hills.kz", address: "Алматы, ул. Абая, 1" }),
    { email: "hello@7hills.kz", phone: "+7 (727) 100-20-30", supportEmail: "help@7hills.kz", address: "Алматы, ул. Абая, 1", privacyUrl: "/privacy" },
  );
  assert.equal(contactsFromSettings({ privacy_url: "https://7hills.kz/policy.pdf" }).privacyUrl, "https://7hills.kz/policy.pdf");
  // Nothing stored yet, or a database that is down: what the site always showed.
  assert.deepEqual(contactsFromSettings({}), defaultContacts);
});

test("a value that would make a broken link falls back to the default", () => {
  const contacts = contactsFromSettings({ contact_email: "не почта", contact_phone: "звоните", support_email: "a@b.kz?cc=x@y.kz", address: "   ", privacy_url: "javascript:alert(1)" });
  assert.deepEqual(contacts, defaultContacts);
  assert.ok(!isEmailAddress("a@b.kz\nBcc: x@y.kz"));
  assert.ok(!isPhoneNumber("123"));
  assert.ok(isPhoneNumber("8 701 123 45 67"));
  // The privacy link ends up in an href: a page of the site or https only.
  for (const good of ["/privacy", "/docs/privacy#data", "https://7hills.kz/policy.pdf"]) assert.ok(isPrivacyUrl(good), good);
  for (const bad of ["", "//evil.example", "http://7hills.kz/policy", "javascript:alert(1)", "privacy", 'https://x"onmouseover=1']) assert.ok(!isPrivacyUrl(bad), bad);
});

test("the privacy link the CMS holds is the one the site shows", async () => {
  for (const page of ["src/components/site/RequestDialog.tsx", "src/components/site/SiteFooter.tsx"]) {
    const source = await read(page);
    assert.match(source, /<PrivacyLink\b/, `${page} does not use the CMS privacy link`);
    assert.doesNotMatch(source, /href="\/privacy"/, `${page} still hard-codes /privacy`);
  }
  const settings = await read("src/app/api/admin/settings/route.ts");
  assert.match(settings, /const editableKeys = Object\.values\(contactSettingKeys\);/);
  assert.match(settings, /isPrivacyUrl\(value\)/);
  assert.doesNotMatch(settings, /"site_name"/, "a setting nothing reads must not be offered");
});

test("links are built the way a browser and a phone expect them", () => {
  assert.equal(phoneHref("+7 (7172) 573-573"), "tel:+77172573573");
  assert.equal(phoneHref("8 701 123 45 67"), "tel:87011234567");
  assert.equal(mailtoHref("info@7hills.kz"), "mailto:info@7hills.kz");
  assert.equal(mailtoHref("info@7hills.kz", "Резюме Seven Hills"), "mailto:info@7hills.kz?subject=%D0%A0%D0%B5%D0%B7%D1%8E%D0%BC%D0%B5%20Seven%20Hills");
});

test("no page of the Kazakhstan site carries its own copy of the contacts", async () => {
  const pages = [
    "src/components/site/SiteHeader.tsx",
    "src/components/site/SiteFooter.tsx",
    "src/components/site/CtaBand.tsx",
    "src/components/site/RequestDialog.tsx",
    "src/components/v7/ContactV7.tsx",
    "src/site/content/home.ts",
    "src/site/components/subpage-shell.tsx",
    "src/app/(site)/contacts/page.tsx",
    "src/app/(site)/support/page.tsx",
    "src/app/(site)/privacy/page.tsx",
    "src/app/(site)/careers/page.tsx",
    "src/app/(site)/partnership/page.tsx",
    "src/app/(site)/request/page.tsx",
    "src/app/(classic)/admin/admin-experience.tsx",
  ];
  for (const page of pages) {
    const source = await read(page);
    for (const literal of ["info@7hills.kz", "support@7hills.kz", "573-573", "tel:+77172573573", "Мәнгілік"]) {
      assert.ok(!source.includes(literal), `${page} still hard-codes ${literal}`);
    }
  }

  // Read once in the root layout, refreshed after a save and periodically, so a
  // page built without a database does not keep the defaults forever.
  const layout = await read("src/app/(classic)/layout.tsx");
  assert.match(layout, /const contacts = await readSiteContacts\(\)/);
  assert.match(layout, /<SiteContactsProvider contacts=\{contacts\}>/);
  assert.match(layout, /export const dynamic = "force-dynamic";/);
  const siteLayout = await read("src/app/(site)/layout.tsx");
  assert.match(siteLayout, /readSiteContacts\(\)/);
  assert.match(siteLayout, /<SiteContactsProvider contacts=\{contacts\}>/);
  assert.match(siteLayout, /export const revalidate = 300;/);
  const settings = await read("src/app/api/admin/settings/route.ts");
  assert.match(settings, /revalidatePath\("\/", "layout"\)/);
  assert.match(settings, /if \(invalid\) return Response\.json\(\{ error: invalid \}, \{ status: 400 \}\)/);
});

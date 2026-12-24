import type { SiteContacts } from "./site-contacts";

/**
 * schema.org descriptions of the sites, for search engines: who the company
 * is, where a page sits, what an article or a product is. Plain builders —
 * the pages pass in what they already render, so the data never says anything
 * the page does not.
 */

type Crumb = { name: string; url: string };

/** `+7 (7172) 573-573` → `+77172573573`, as schema.org wants a phone. */
const dialable = (phone: string) => phone.replace(/[^\d+]/g, "");

export function organization({ name, url, logo, foundingDate, email, phone, address, supportEmail, sameAs }: {
  name: string;
  url: string;
  logo: string;
  foundingDate?: string;
  email: string;
  phone?: string;
  /** Street and city, as the site prints them; the country separately. */
  address?: { street: string; locality: string; country: string };
  supportEmail?: string;
  sameAs?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url,
    logo,
    ...(foundingDate ? { foundingDate } : {}),
    email,
    ...(phone ? { telephone: dialable(phone) } : {}),
    ...(address ? { address: { "@type": "PostalAddress", streetAddress: address.street, addressLocality: address.locality, addressCountry: address.country } } : {}),
    ...(supportEmail ? { contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", email: supportEmail, ...(phone ? { telephone: dialable(phone) } : {}) }] } : {}),
    ...(sameAs?.length ? { sameAs } : {}),
  };
}

/** The Kazakhstan company, from the contacts the CMS holds. */
export function kazakhstanOrganization(origin: string, contacts: SiteContacts) {
  // «Астана, проспект Мәнгілік Ел, 20/1, 3 этаж»: the city first, then the street.
  const [locality, ...street] = contacts.address.split(",").map((part) => part.trim());
  return organization({
    name: "Seven Hills of Kazakhstan",
    url: origin,
    logo: `${origin}/icon.png`,
    foundingDate: "2005",
    email: contacts.email,
    phone: contacts.phone,
    address: street.length ? { street: street.join(", "), locality, country: "KZ" } : undefined,
    supportEmail: contacts.supportEmail,
  });
}

export function website({ name, url, inLanguage }: { name: string; url: string; inLanguage: string | string[] }) {
  return { "@context": "https://schema.org", "@type": "WebSite", name, url, inLanguage };
}

export function breadcrumbs(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url })),
  };
}

export function article({ headline, description, url, image, datePublished, publisher }: {
  headline: string;
  description: string;
  url: string;
  image?: string;
  datePublished?: string;
  publisher: { name: string; logo: string };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    mainEntityOfPage: url,
    ...(image ? { image: [image] } : {}),
    ...(datePublished ? { datePublished } : {}),
    author: { "@type": "Organization", name: publisher.name },
    publisher: { "@type": "Organization", name: publisher.name, logo: { "@type": "ImageObject", url: publisher.logo } },
  };
}

export function product({ name, description, url, image, brand, category }: {
  name: string;
  description: string;
  url: string;
  image?: string;
  brand: string;
  category?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    url,
    ...(image ? { image: [image] } : {}),
    brand: { "@type": "Brand", name: brand },
    ...(category ? { category } : {}),
  };
}

export function faqPage(questions: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
  };
}

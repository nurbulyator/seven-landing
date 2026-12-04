import Link from "next/link";
import { ArrowIcon, Photo } from "../../../../site/components/section/ui";
import { czPath, productVisual, type Locale, type Product } from "../content";

/** A product as a card with its photograph — the catalogue and the homepage grid. */
export function CzProductCard({ locale, product, index }: { locale: Locale; product: Product; index: number }) {
  return (
    <Link
      href={czPath(locale, undefined, product.slug)}
      className="group flex flex-col overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)]"
    >
      <span className="relative block aspect-[4/3] overflow-hidden bg-[#050708]">
        <span className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]">
          <Photo visual={productVisual(index)} src={product.image} alt={product.name} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
        </span>
        <span className="absolute inset-0 bg-gradient-to-t from-[#050708]/55 to-transparent" />
        <span className="absolute top-5 start-5 text-[0.9rem] font-semibold text-white/85 tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <span className="absolute top-4 end-4 grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-md transition-[background-color,color,transform] duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#050708]">
          <ArrowIcon />
        </span>
      </span>
      <span className="flex flex-1 flex-col p-7 sm:p-8">
        <span className="text-[0.88rem] font-medium text-accent-ink dark:text-accent">{product.shortTitle}</span>
        <h2 className="mt-2 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{product.name}</h2>
        <p className="mt-3 leading-snug text-fg/65">{product.shortDescription}</p>
      </span>
    </Link>
  );
}

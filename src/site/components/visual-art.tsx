"use client";

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import { Blocks, Check, CircuitBoard, Cloud, CodeXml, Database, FileText, LockKeyhole, Radio, Server, ShieldCheck, Workflow } from "lucide-react";
import type { VisualContent, IllustrationKind } from "../site-content";
import { renderedArt, RichArt } from "./rich-art";
import { withBasePath } from "../site-origin";

type ArtProps = { visual: VisualContent; className?: string; sizes?: string; priority?: boolean; src?: string; alt?: string };

/** One shared visual language; each scene explains a different capability. */
export function VisualArt({ visual, className = "", sizes = "100vw", priority = false, src, alt }: ArtProps) {
  const id = useId().replace(/:/g, "");
  const artRef = useRef<HTMLDivElement>(null);
  const kind = visual.illustration;
  const illustrated = Boolean(kind && (!src || src === visual.src || src === visual.light));
  useEffect(() => {
    const node = artRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle("ambient-visible", entry.isIntersecting);
    }, { threshold: .1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [illustrated]);
  if (!kind || src && src !== visual.src && src !== visual.light) {
    return <Image className={className} src={withBasePath(src ?? visual.src)} alt={alt ?? visual.alt} fill sizes={sizes} preload={priority} />;
  }
  const rendered = renderedArt[kind];
  if (rendered) return <div ref={artRef} className={`visual-art rich-art ${className}`} role="img" aria-label={alt ?? visual.alt} data-illustration={kind}>
    <RichArt kind={kind} src={rendered} sizes={sizes} preload={priority} />
  </div>;
  const paint = (name: string) => `url(#${id}-${name})`;
  const panel = (x: number, y: number, w: number, h: number, children?: React.ReactNode, extra = "") => (
    <g className={`art-panel ${extra}`}>
      <rect x={x + 6} y={y + 10} width={w} height={h} rx="24" fill={paint("edge")} opacity=".7" />
      <rect x={x} y={y} width={w} height={h} rx="24" fill={paint("glass")} stroke={paint("rim")} strokeWidth="1.5" />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="21" fill="none" stroke={paint("rim")} strokeWidth=".5" opacity=".4" />
      <path d={`M${x + 17} ${y + h - 13}h18m7 0h9`} className="art-detail" opacity=".4" />
      <circle cx={x + w - 14} cy={y + 14} r="2.5" className="art-accent-fill art-status" />
      {children}
    </g>
  );
  const disc = (x: number, y: number, r: number, glyph: React.ReactNode, extra = "") => (
    <g className={`art-disc ${extra}`}>
      <ellipse cx={x + 7} cy={y + 17} rx={r} ry={r} fill={paint("edge")} opacity=".65" />
      <circle cx={x} cy={y} r={r} fill={paint("glass")} stroke={paint("rim")} strokeWidth="1.7" />
      <circle cx={x} cy={y} r={r * .73} fill={paint("glass")} stroke={paint("rim")} strokeWidth="1" />
      <path d={`M${x-r*.73} ${y-r*.48}Q${x-r*.15} ${y-r} ${x+r*.5} ${y-r*.68}`} fill="none" stroke={paint("rim")} strokeWidth="3" strokeLinecap="round" opacity=".8" />
      {glyph}
    </g>
  );
  const icon = (Icon: typeof Database, x: number, y: number, size = 54, accent = true) => <Icon x={x} y={y} width={size} height={size} strokeWidth={1.6} className={accent ? "art-accent" : "art-muted"} />;
  const link = (d: string) => <g><path d={d} className="art-wire" /><path d={d} className="art-flow" pathLength="1" /></g>;
  const bars = (x: number, y: number) => <g className="art-bars">{[38, 66, 49, 93, 76].map((h, i) => <rect key={i} x={x + i * 19} y={y - h} width="10" height={h} rx="5" className="art-accent-fill" style={{ animationDelay: `${i * -.7}s` }} />)}</g>;
  const status = (x: number, y: number) => <circle cx={x} cy={y} r="5" className="art-status art-accent-fill" />;
  const artModule = (x: number, y: number, Icon: typeof Database) => panel(x, y, 104, 94, icon(Icon, x + 29, y + 23, 46));

  const network = (hero = false) => <>
    <g className="art-network-links">
      {link("M155 132H236Q262 132 262 158V180")}
      {link("M455 132H378Q352 132 352 158V180")}
      {link("M155 327H230Q256 327 256 301V266")}
      {link("M455 327H386Q360 327 360 301V266")}
      {link("M310 87V151")}
    </g>
    <g className="art-float art-float--slow">{artModule(53, 84, Database)}</g>
    <g className="art-float art-float--reverse">{artModule(443, 84, ShieldCheck)}</g>
    {artModule(53, 280, Server)}
    <g className="art-float">{artModule(443, 280, CodeXml)}</g>
    <g className="art-cloud">{icon(Cloud, 282, 36, 56, false)}</g>
    {disc(310, 222, 101, <><text x="310" y="231" textAnchor="middle" className="art-monogram">7H</text><text x="310" y="259" textAnchor="middle" className="art-caption">CONNECTED SYSTEMS</text></>, "art-core")}
    {hero && <><circle cx="310" cy="222" r="131" className="art-orbit" /><circle cx="310" cy="91" r="5" className="art-accent-fill art-orbit-dot" /></>}
  </>;
  const scene = (type: IllustrationKind): React.ReactNode => {
    switch (type) {
      case "hero": case "architecture": return network(type === "hero");
      case "automation": return <>
        {link("M182 138H250Q280 138 280 168V206H330")}
        {link("M169 310H240Q270 310 270 280V254H330")}
        <g className="art-float">{panel(73, 53, 144, 174, <>{icon(FileText, 115, 83, 54)}<path d="M100 159H187M100 179H164M100 199H178" className="art-detail" /></>)}</g>
        {panel(84, 259, 134, 103, <>{icon(Workflow, 104, 283, 43)}{status(190, 287)}<text x="167" y="330" className="art-caption">ERP</text></>)}
        {panel(309, 123, 221, 211, <><text x="338" y="163" className="art-caption">WORKFLOW</text><path d="M336 178H503M336 220H503M336 261H503" className="art-detail" />{[199, 241, 283].map((y, i) => <g key={y}><rect x="337" y={y - 5} width={85 + i * 12} height="8" rx="4" className="art-muted-fill" />{icon(Check, 472, y - 12, 21)}</g>)}</>)}
        {disc(436, 337, 48, icon(Database, 418, 319, 36), "art-float art-float--reverse")}
      </>;
      case "web": return <>
        <g opacity=".45">{panel(153, 57, 353, 248)}</g>
        <g opacity=".65">{panel(121, 82, 353, 248)}</g>
        {panel(84, 111, 392, 253, <><path d="M85 157H476" className="art-detail" /><circle cx="112" cy="135" r="4" className="art-accent-fill" /><circle cx="130" cy="135" r="4" className="art-muted-fill" /><circle cx="148" cy="135" r="4" className="art-muted-fill" /><rect x="113" y="184" width="110" height="139" rx="12" className="art-muted-fill" /><rect x="246" y="185" width="181" height="12" rx="6" className="art-accent-fill" /><rect x="246" y="211" width="132" height="8" rx="4" className="art-muted-fill" /><rect x="246" y="230" width="163" height="8" rx="4" className="art-muted-fill" /><rect x="246" y="275" width="77" height="42" rx="10" className="art-button art-accent-fill" /><rect x="336" y="275" width="90" height="42" rx="10" className="art-muted-fill" />{icon(Blocks, 137, 225, 62)}</>)}
        {disc(480, 143, 65, icon(CodeXml, 451, 114, 58), "art-float")}
      </>;
      case "ai": return <>
        {link("M145 112L247 166M153 328L248 269M395 214H466M310 79V139")}
        {[ [119, 98], [133, 336], [309, 67], [491, 214] ].map(([x,y], i) => <g key={i}>{disc(x,y,27, <circle cx={x} cy={y} r="6" className="art-status art-accent-fill" />)}</g>)}
        {disc(306, 219, 99, icon(CircuitBoard, 266, 179, 80), "art-core")}
        <g className="art-float">{panel(386, 268, 145, 114, <>{bars(411, 359)}<text x="407" y="291" className="art-caption">INSIGHTS</text></>)}</g>
        <path d="M67 223L89 223L101 205L114 241L128 214L152 214" className="art-chart-line" />
      </>;
      case "security": return <>
        <g opacity=".5">{panel(100, 88, 399, 270, <><path d="M102 133H496" className="art-detail" />{status(469, 112)}<path d="M130 158H173M130 185H156M130 212H166M130 239H155" className="art-detail" /></>)}</g>
        <circle cx="300" cy="214" r="140" className="art-protection" />
        {disc(300, 214, 103, icon(ShieldCheck, 254, 168, 92), "art-core art-float--slow")}
        {disc(465, 329, 44, icon(LockKeyhole, 447, 311, 36), "art-float")}
        <g className="art-security-node">{status(149, 305)}{status(158, 76)}</g>
      </>;
      case "infrastructure": return <>
        <ellipse cx="296" cy="375" rx="174" ry="20" className="art-ground" />
        {[79, 160, 241].map((y, i) => <g key={y} className={i === 0 ? "art-float art-float--slow" : ""}>{panel(141, y, 312, 67, <>{icon(Server, 161, y + 17, 34, false)}<path d={`M216 ${y+25}H306M216 ${y+40}H276`} className="art-detail" />{[354, 374, 394, 414].map((x,j) => <circle key={x} cx={x} cy={y+33} r="4" className="art-status art-accent-fill" style={{animationDelay:`${(i+j)*-.8}s`}} />)}</>)}</g>)}
        {link("M299 320V361H484V310")}
        {disc(489, 272, 48, icon(Cloud, 466, 249, 46))}
      </>;
      case "supply": return <>
        <ellipse cx="305" cy="380" rx="171" ry="19" className="art-ground" />
        <g className="art-float art-float--slow">
          <path d="M159 178L306 252L456 178V310L306 388L159 310Z" fill={paint("glass")} stroke={paint("rim")} strokeWidth="2" />
          <path d="M306 252V388L456 310V178Z" fill={paint("edge")} opacity=".7" />
          <path d="M159 178L306 100L456 178L306 252Z" fill={paint("glass")} stroke={paint("rim")} strokeWidth="2" />
          <path d="M159 178L101 120L250 47L306 100M456 178L511 120L364 47L306 100" fill={paint("glass")} stroke={paint("rim")} strokeWidth="1.5" />
          <path d="M306 252V388" className="art-detail" />
          {icon(CircuitBoard, 270, 123, 72)}
          <path d="M352 278L414 247V284L352 316Z" className="art-accent-fill" opacity=".7" />
        </g>
        {disc(472, 308, 49, icon(Check, 449, 285, 46), "art-float art-float--reverse")}
      </>;
      case "expertise": return <>
        <g transform="translate(45 8)">
          {Array.from({length:6},(_,i)=><g key={i}><path d={`M${174+i*32} 93V126M${174+i*32} 313V348M116 ${150+i*27}H146M366 ${150+i*27}H396`} className="art-pin" /></g>)}
          {panel(139, 117, 234, 205, <><rect x="164" y="143" width="184" height="152" rx="18" fill={paint("glass")} stroke={paint("rim")} />{icon(CircuitBoard, 211, 174, 90)}</>, "art-float art-float--slow")}
        </g>
        {disc(455, 315, 60, icon(ShieldCheck, 428, 288, 54), "art-float")}
        {link("M128 220H76V102H202")}
      </>;
      case "field": return <>
        {link("M152 164H247M395 258H496V113")}
        {panel(97, 114, 110, 213, <><rect x="112" y="141" width="80" height="115" rx="11" fill={paint("edge")} />{icon(Radio, 131, 178, 42)}{status(153, 291)}</>, "art-float")}
        {disc(328, 226, 102, icon(Radio, 288, 186, 80), "art-core")}
        {artModule(459, 65, ShieldCheck)}
        <path d="M277 332Q328 369 379 332M254 351Q328 403 402 351" className="art-signal-ring" />
      </>;
    }
  };
  return <div ref={artRef} className={`visual-art ${className}`} role="img" aria-label={alt ?? visual.alt} data-illustration={kind}>
    {kind === "expertise" && <div className="art-photo"><Image src={withBasePath(visual.src)} alt="" fill sizes={sizes} style={{objectFit:"cover"}} /></div>}
    <svg viewBox="0 0 600 440" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" className="art-stop-top" /><stop offset=".52" className="art-stop-mid" /><stop offset="1" className="art-stop-bottom" /></linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="art-stop-rim" /><stop offset="1" className="art-stop-rim-end" /></linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="art-stop-edge" /><stop offset="1" className="art-stop-edge-end" /></linearGradient>
      </defs>
      <ellipse cx="303" cy="230" rx="237" ry="175" className="art-halo" />
      {scene(kind)}
    </svg>
  </div>;
}

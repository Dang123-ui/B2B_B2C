"use client";

import "./v39-solutions.css";
import { useEffect, useRef } from "react";

interface V39CatalogProduct {
  id: string;
  n: string;
  b?: string;
  co?: string;
  qc?: string;
  slug?: string;
  img?: string | null;
}

declare global {
  interface Window {
    FUDII?: { P?: V39CatalogProduct[] };
    F?: {
      toast?: (msg: string, kind?: string) => void;
      addQ?: (id: string, qty?: number) => void;
    };
    __F2B_RUN_SOL30?: () => void;
    __F2B_RUN_X32?: () => void;
  }
}

const loadedScripts = new Map<string, Promise<void>>();

function loadScriptOnce(src: string): Promise<void> {
  const cached = loadedScripts.get(src);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === "1") {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => {
      script.dataset.loaded = "1";
      resolve();
    };
    script.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
  loadedScripts.set(src, promise);
  return promise;
}

export interface V39SolutionRuntimeProps {
  slug: string;
  model: string;
  t32: string;
  html: string;
  enableInteractiveTools?: boolean;
}

export function V39SolutionRuntime({
  slug,
  model,
  t32,
  html,
  enableInteractiveTools = true,
}: V39SolutionRuntimeProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = hostRef.current;
    if (!root || typeof window === "undefined") return;

    let cancelled = false;

    // Set body attributes expected by sol30.js & x32.js (restored cleanly on unmount)
    const prevRoot = document.body.getAttribute("data-root");
    const prevModel = document.body.getAttribute("data-model");
    const prevT32 = document.body.getAttribute("data-t32");
    document.body.setAttribute("data-root", "");
    if (model) document.body.setAttribute("data-model", model);
    if (t32) document.body.setAttribute("data-t32", t32);

    // Bridge window.F.addQ & window.F.toast directly to our Next.js QuoteDrawer
    const dispatchQuoteAdd = (code: string, qty = 1) => {
      const list = window.FUDII?.P ?? [];
      const found = list.find((item) => String(item.id) === String(code));
      const supplier =
        found?.co === "PKG"
          ? "Phát Kiến Gia"
          : found?.co === "DT"
            ? "Đồng Thắng"
            : "Phát Kiến Gia / Đồng Thắng";

      window.dispatchEvent(
        new CustomEvent("f2b:add-quote", {
          detail: {
            code: String(code),
            slug: found?.slug ?? String(code),
            name: found?.n ?? `Mã sản phẩm ${code}`,
            pack: found?.qc ?? "Quy cách chuẩn B2B",
            supplier,
            imageUrl: found?.img ?? `/images/v39/pc/${code}.webp`,
            qty: Math.max(1, Number(qty) || 1),
          },
        }),
      );
      window.dispatchEvent(new CustomEvent("f2b:open-quote"));
    };

    window.F = {
      ...(window.F ?? {}),
      addQ: dispatchQuoteAdd,
      toast: () => {
        // QuoteDrawer opens immediately on addQ; keep silent no-op toast for tool feedback
      },
    };

    // Delegated click handler for .pl33 carousel arrows & quote buttons
    const onRootClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Best-seller horizontal rail scroll buttons (`[data-pl33s="-1"|"1"]`)
      const scrollBtn = target.closest<HTMLElement>("[data-pl33s]");
      if (scrollBtn) {
        const dir = Number(scrollBtn.getAttribute("data-pl33s") || "1");
        const sec = scrollBtn.closest(".pl33");
        const track = sec?.querySelector<HTMLElement>(".pl33-t");
        if (track) {
          track.scrollBy({ left: dir * Math.max(260, track.clientWidth * 0.72), behavior: "smooth" });
        }
        return;
      }

      // Direct quote buttons on best-seller cards (`[data-pl33q="<code>"]`)
      const plBtn = target.closest<HTMLElement>("[data-pl33q]");
      if (plBtn) {
        const code = plBtn.getAttribute("data-pl33q");
        if (code) dispatchQuoteAdd(code, 1);
        return;
      }

      // Combo quote buttons on Mẹ thông thái (`[data-cb34q="id1,id2,..."]`)
      const cbBtn = target.closest<HTMLElement>("[data-cb34q]");
      if (cbBtn) {
        const ids = (cbBtn.getAttribute("data-cb34q") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        ids.forEach((id) => dispatchQuoteAdd(id, 1));
      }
    };

    root.addEventListener("click", onRootClick);

    // Load v39 interactive catalog & tools (sol30.js + x32.js) for segment pages
    if (enableInteractiveTools) {
      void (async () => {
        try {
          await loadScriptOnce("/v39-sol/catalog.js");
          await loadScriptOnce("/v39-sol/tools.js");
          await loadScriptOnce("/v39-sol/sol30.js");
          await loadScriptOnce("/v39-sol/x32.js");
          if (cancelled) return;
          window.__F2B_RUN_SOL30?.();
          window.__F2B_RUN_X32?.();
        } catch {
          // Static HTML remains 100% readable even if tool scripts fail
        }
      })();
    }

    return () => {
      cancelled = true;
      root.removeEventListener("click", onRootClick);
      if (prevRoot === null) document.body.removeAttribute("data-root");
      else document.body.setAttribute("data-root", prevRoot);
      if (prevModel === null) document.body.removeAttribute("data-model");
      else document.body.setAttribute("data-model", prevModel);
      if (prevT32 === null) document.body.removeAttribute("data-t32");
      else document.body.setAttribute("data-t32", prevT32);
    };
  }, [slug, model, t32, enableInteractiveTools]);

  return (
    <div
      ref={hostRef}
      className="v39-full-bleed v39-sol-page"
      data-v27="1"
      data-v24="1"
      data-v28="1"
      data-model={model || undefined}
      data-t32={t32 || undefined}
      data-root=""
      // Exact curated HTML from FOOD2BIZ_v39 reference with rewritten Next.js routes & local assets
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

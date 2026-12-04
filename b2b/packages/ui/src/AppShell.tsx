import Link from "next/link";
import type { ReactNode } from "react";

export interface NavItem {
  href: string;
  label: string;
}

/** Khung chung của cả 3 web: thanh trên cùng (tên web + menu) và vùng nội dung. */
export function AppShell({
  title,
  nav = [],
  children,
}: {
  title: string;
  nav?: NavItem[];
  children: ReactNode;
}) {
  return (
    <>
      <header className="shell-header">
        <Link className="shell-brand" href="/">
          FUDII <span>{title}</span>
        </Link>
        {nav.length > 0 && (
          <nav aria-label="Menu chính">
            {nav.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="shell-main">{children}</main>
    </>
  );
}

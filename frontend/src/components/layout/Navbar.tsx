"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Logo } from "./Logo";
import { NAV_ITEMS, isActive } from "./navItems";

/** Desktop sidebar navigation. */
export function Navbar() {
  const pathname = usePathname();
  const { customer, user } = useAuth();
  const name = customer?.name ?? user?.name ?? "";

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-stone-200/80 bg-[#fffaf3]/85 px-4 py-6 backdrop-blur-md lg:flex">
      <Link href="/home" className="mb-8 px-2">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-emerald-100 text-emerald-900" : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900"
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>
      {name && (
        <Link href="/profile" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-stone-100">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-800">
            {name[0]?.toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-stone-800">{name}</span>
            <span className="block truncate text-xs text-stone-500">{customer?.email ?? user?.email}</span>
          </span>
        </Link>
      )}
    </aside>
  );
}

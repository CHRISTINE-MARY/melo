"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { GlowWash } from "./GlowWash";
import { Logo } from "./Logo";
import { Navbar } from "./Navbar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="relative flex min-h-screen">
      <GlowWash className="fixed inset-0 z-0" />
      <Navbar />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center border-b border-stone-200/80 bg-[#fffaf3]/90 px-4 backdrop-blur-md lg:hidden">
          <Link href="/home">
            <Logo />
          </Link>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-6 lg:px-10 lg:pt-10 lg:pb-16">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}

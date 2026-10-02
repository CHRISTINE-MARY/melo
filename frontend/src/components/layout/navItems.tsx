import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

export const NAV_ITEMS: { href: string; label: string; icon: ReactNode }[] = [
  { href: "/home", label: "Home", icon: icon(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>) },
  { href: "/pantry", label: "Pantry", icon: icon(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M4 9h16M4 15h16M9 6h.01M9 12h.01M9 18h.01" /></>) },
  { href: "/saved", label: "Saved", icon: icon(<path d="M6 3h12v18l-6-4-6 4z" />) },
  { href: "/nutrition", label: "Nutrition", icon: icon(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>) },
  { href: "/profile", label: "Profile", icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>) },
];

export const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

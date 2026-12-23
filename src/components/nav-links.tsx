"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/auth";
import { IconHome, IconLoan, IconMarket, IconSeed, IconUser } from "./icons";

type Item = { href: string; label: string; icon: "home" | "seed" | "market" | "loan" | "user"; match: string[] };

function itemsFor(role: Role | null): Item[] {
  if (role === "admin") {
    return [
      { href: "/", label: "Home", icon: "home", match: ["/"] },
      { href: "/admin", label: "Review", icon: "loan", match: ["/admin"] },
      { href: "/seeds", label: "Seeds", icon: "seed", match: ["/seeds"] },
      { href: "/market", label: "Market", icon: "market", match: ["/market"] },
      { href: "/account", label: "Account", icon: "user", match: ["/account"] },
    ];
  }
  if (role === "seller") {
    return [
      { href: "/", label: "Home", icon: "home", match: ["/"] },
      { href: "/sell", label: "Sell", icon: "market", match: ["/sell"] },
      { href: "/market", label: "Market", icon: "seed", match: ["/market"] },
      { href: "/sell/orders", label: "Orders", icon: "loan", match: ["/sell/orders"] },
      { href: "/account", label: "Account", icon: "user", match: ["/account"] },
    ];
  }
  return [
    { href: "/", label: "Home", icon: "home", match: ["/"] },
    { href: "/seeds", label: "Seeds", icon: "seed", match: ["/seeds", "/cart", "/checkout", "/orders"] },
    { href: "/market", label: "Market", icon: "market", match: ["/market"] },
    { href: "/loans", label: "Loans", icon: "loan", match: ["/loans"] },
    { href: role ? "/account" : "/login", label: role ? "Account" : "Log in", icon: "user", match: ["/account", "/login", "/signup"] },
  ];
}

function Icon({ name }: { name: Item["icon"] }) {
  if (name === "seed") return <IconSeed />;
  if (name === "market") return <IconMarket />;
  if (name === "loan") return <IconLoan />;
  if (name === "user") return <IconUser />;
  return <IconHome />;
}

function isActive(pathname: string, item: Item) {
  if (item.href === "/") return pathname === "/";
  return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function NavLinks({ role, variant }: { role: Role | null; variant: "mobile" | "desktop" }) {
  const pathname = usePathname();
  const items = itemsFor(role);
  const shown = variant === "desktop" ? items.filter((item) => item.href !== "/") : items;
  return (
    <>
      {shown.map((item) => {
        const active = isActive(pathname, item);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {variant === "mobile" ? <Icon name={item.icon} /> : null}
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

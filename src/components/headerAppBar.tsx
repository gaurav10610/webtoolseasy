"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CustomSvgIcon } from "./lib/icons";
import ApplicationIcon from "@/data/icons/app-icon.svg";
import { ThemeModeToggle } from "./ThemeModeToggle";

const navigationItems = [
  {
    name: "Studio",
    href: "/",
    badge: "AI",
    description: "Zero-upload video shrinker, Whisper AI & trim",
  },
  {
    name: "Presets",
    href: "/media",
    badge: "28",
    description: "Discord 10MB, WhatsApp 16MB, MOV/MKV converters",
  },
  {
    name: "DropStream",
    href: "/drop",
    badge: "P2P",
    description: "Browser-to-browser direct OPFS transfer",
  },
  {
    name: "BeamSuite",
    href: "/beam",
    badge: "OBS",
    description: "Wireless camera & screen bridge to OBS",
  },
  {
    name: "CodePair",
    href: "/codepair",
    badge: "IDE",
    description: "Zero-cloud real-time pair programming",
  },
  {
    name: "Tools",
    href: "/tools",
    badge: "100+",
    description: "Developer, PDF, image, text & security utilities",
  },
];

export default function HeaderAppBar({
  className = "",
}: Readonly<{ className?: string }>) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md transition-colors ${className}`}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2">
          {/* Logo and Brand */}
          <div className="flex min-w-0 items-center gap-3 xl:gap-5">
            <Link
              href="/"
              title="WebToolsEasy Home"
              className="group flex shrink-0 items-center gap-2 no-underline"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shadow-2xs transition-transform duration-150 group-hover:scale-105">
                <CustomSvgIcon
                  size="medium"
                  className="text-blue-600 dark:text-blue-400"
                >
                  <ApplicationIcon />
                </CustomSvgIcon>
              </div>
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                  WebToolsEasy
                </span>
                <span className="hidden xl:inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Zero-Cloud
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1 text-xs xl:text-sm font-medium">
              {navigationItems.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 font-semibold"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white"
                    }`}
                  >
                    <span>{item.name}</span>
                    {item.badge && (
                      <span
                        className={`hidden xl:inline-block rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                          isActive
                            ? "bg-blue-200/60 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Action Controls: Theme Switcher & Mobile Menu */}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeModeToggle />

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex lg:hidden items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <nav className="flex flex-col space-y-1">
            {navigationItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl p-3 min-h-[48px] text-sm transition-colors ${
                    isActive
                      ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 font-semibold"
                      : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="font-medium text-sm">{item.name}</div>
                    {item.description && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                        {item.description}
                      </div>
                    )}
                  </div>
                  {item.badge && (
                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}

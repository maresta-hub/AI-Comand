"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Orbit, Play } from "lucide-react";
import { nav } from "./Routes";
export default function Shell({
  children,
  activePath,
}: {
  children: React.ReactNode;
  activePath?: string;
}) {
  const current = usePathname();
  const pathname = activePath ?? current;
  return (
    <div className="shell">
      <header className="top">
        <Link className="brand" href="/">
          <span className="brandmark">
            <Orbit size={22} />
          </span>
          JARVIS
        </Link>
        <div className="topright">
          <span className="status">
            <i />
            Simulated telemetry
          </span>
          <Link
            className="guide-link"
            aria-label="Guided demo"
            href="/review"
            title="Guided demo"
          >
            <Play size={15} /> <span>Guided demo</span>
          </Link>
        </div>
      </header>
      <aside className="sidebar">
        <nav>
          {nav.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              aria-label={label}
              title={label}
              aria-current={pathname === href ? "page" : undefined}
              className={pathname === href ? "active" : ""}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

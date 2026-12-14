import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Logo } from "./Logo";

const links = [
  { to: "/#benefits", label: "Benefits" },
  { to: "/#how", label: "How it works" },
  { to: "/#faq", label: "FAQ" },
  { to: "/login", label: "Sign in" },
];

export function PublicNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const line = "ease-base absolute left-0 h-0.5 w-6 rounded-full bg-stone-900 transition duration-500";

  return (
    <header>
      <nav className="fixed top-3 left-1/2 z-40 flex w-max max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-6 rounded-2xl border border-stone-200 bg-white/70 px-4 py-2 backdrop-blur-md">
        <Logo />
        <div className="hidden items-center gap-4 md:flex">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="title-4 whitespace-nowrap hover:text-amber-800">
              {link.label}
            </Link>
          ))}
          <NavLink to="/signup" className="btn whitespace-nowrap">
            Create manager account
          </NavLink>
        </div>
        <button
          className="relative h-4 w-6 cursor-pointer md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className={`${line} top-0 ${open ? "translate-y-[7px] rotate-45" : ""}`} />
          <span className={`${line} bottom-0 ${open ? "-translate-y-[7px] -rotate-45" : ""}`} />
        </button>
      </nav>

      {open && <div className="fixed inset-0 z-30 bg-stone-50/95 backdrop-blur-xl md:hidden" />}
      {open && (
        <div className="fixed inset-0 z-30 flex flex-col gap-6 px-6 pt-24 md:hidden">
          {[...links, { to: "/signup", label: "Create manager account" }].map((link, i) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={close}
              className="heading-5 menu-link"
              style={{ animationDelay: `${Math.min(i * 60, 400)}ms` }}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}

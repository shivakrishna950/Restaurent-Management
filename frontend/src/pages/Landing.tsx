import {
  CaretDownIcon,
  CookingPotIcon,
  LockKeyIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  TrafficSignalIcon,
} from "@phosphor-icons/react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Footer, repoUrl } from "../components/Footer";
import { PublicNav } from "../components/PublicNav";
import { Reveal } from "../components/Reveal";
import { TaglineReveal } from "../components/TaglineReveal";

const benefits = [
  {
    icon: CookingPotIcon,
    title: "The kitchen screen updates live",
    text: "A new order appears for the chef without anyone refreshing the page.",
  },
  {
    icon: TrafficSignalIcon,
    title: "Each dish has its own status",
    text: "Pending, preparing, ready and served, so a waiter knows what to pick up.",
  },
  {
    icon: PencilSimpleIcon,
    title: "Orders can still change",
    text: "Add dishes to an open order. Edit or cancel any dish the chef has not started.",
  },
  {
    icon: ReceiptIcon,
    title: "The bill adds up itself",
    text: "GST is applied to the total. Download the invoice as a PDF or send it by email.",
  },
  {
    icon: LockKeyIcon,
    title: "Each role sees its own screens",
    text: "Managers, waiters and chefs get different tools, and the server checks every request.",
  },
];

const steps = [
  ["Set up the restaurant", "The manager adds the menu and creates logins for waiters and chefs."],
  ["Take the order", "The waiter picks dishes for a table, adds notes and sends it to the kitchen."],
  ["Cook, serve and bill", "The chef marks dishes ready. The waiter serves them and finalizes the bill."],
];

const faq = [
  [
    "Is the app finished?",
    "It is still in development. Online payments, table management, reports and password reset are not built yet.",
  ],
  [
    "Who can create an account?",
    "Managers sign up here. A manager then creates the logins for waiters and chefs.",
  ],
  ["Do I need to install anything?", "No. It runs in a web browser on a computer or a phone."],
  [
    "Can one manager run more than one restaurant?",
    "Yes. Each restaurant keeps its own menu, staff and orders.",
  ],
  [
    "Can an order change after it is sent?",
    "Yes. A waiter can add dishes while the order is open, and edit or cancel dishes that are still pending.",
  ],
  [
    "What if the invoice email does not arrive?",
    "The order shows the email status. You can send it again or download the PDF.",
  ],
  ["Can staff see another restaurant’s orders?", "No. Access is limited to the assigned restaurant."],
];

function Cta() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Link to="/signup" className="btn-lg">
        Create manager account
      </Link>
      <p className="caption-2 text-stone-600">Name, email and password. No payment details.</p>
    </div>
  );
}

export function Landing() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
  }, [hash]);

  return (
    <>
      <a
        href="#main"
        className="btn sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <PublicNav />
      <main id="main">
        <section className="flex flex-col items-center gap-6 px-4 pt-24 text-center md:pt-32">
          <h1 className="heading-4 md:heading-1 heading-gradient max-w-[680px]">
            Every order, <br />
            from table to kitchen
          </h1>
          <p className="title-2 max-w-[680px] text-stone-600">
            A web app for restaurant managers, waiters and chefs.
            <br className="hidden md:block" /> Send orders, track each dish and create the invoice.
          </p>
          <Cta />
          <p className="caption-2 text-stone-600">
            In development, with{" "}
            <a href={repoUrl} className="link">
              public source code
            </a>
          </p>
          <img
            src="/kitchen.png"
            alt="Kitchen screen with orders grouped as pending, preparing and ready to serve"
            width={1800}
            height={1200}
            className="mt-4 w-full max-w-4xl rounded-2xl border border-stone-200"
          />
        </section>

        <Reveal className="mx-auto max-w-[680px] px-4 pt-24 text-center">
          <h2 className="heading-4">A paper slip cannot tell you where a dish is</h2>
          <p className="body-3 mt-4 text-stone-600">
            Slips get misread and waiters walk to the kitchen to ask. Here the whole floor works from the same
            order, and its status changes as the food is cooked.
          </p>
        </Reveal>

        <TaglineReveal />

        <section id="benefits" className="mx-auto max-w-5xl scroll-mt-24 px-4">
          <Reveal>
            <h2 className="heading-4 text-center">What you get</h2>
            <ul className="mt-8 flex flex-wrap justify-center gap-4">
              {benefits.map(({ icon: Icon, title, text }) => (
                <li key={title} className="card w-full md:w-[calc((100%-32px)/3)]">
                  <Icon size={32} className="text-amber-700" aria-hidden />
                  <h3 className="title-2 mt-3">{title}</h3>
                  <p className="body-6 mt-2 text-stone-600">{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section id="how" className="mx-auto max-w-5xl scroll-mt-24 px-4 pt-24">
          <Reveal>
            <h2 className="heading-4 text-center">How it works</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map(([title, text], i) => (
                <li key={title} className="card">
                  <span className="heading-5 text-amber-700">{i + 1}</span>
                  <h3 className="title-2 mt-3">{title}</h3>
                  <p className="body-6 mt-2 text-stone-600">{text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section id="faq" className="mx-auto max-w-[680px] scroll-mt-24 px-4 pt-24">
          <Reveal>
            <h2 className="heading-4 text-center">Questions</h2>
            <div className="mt-8 flex flex-col gap-3">
              {faq.map(([question, answer]) => (
                <details key={question} className="card group">
                  <summary className="title-3 flex cursor-pointer list-none items-center justify-between gap-3">
                    {question}
                    <CaretDownIcon
                      className="ease-base shrink-0 transition-transform duration-500 group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="body-6 mt-3 text-stone-600">{answer}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        <Reveal className="px-4 py-24 text-center">
          <h2 className="heading-4 mb-6">Try it with your own menu</h2>
          <Cta />
        </Reveal>
      </main>
      <Footer />
    </>
  );
}

import { useEffect, useRef, useState } from "react";

const lines = ["The waiter sends it once.", "The kitchen sees it right away."];
const words = lines.map((line) => line.split(" "));
const total = words.flat().length;

// Words turn from muted to full colour, one at a time, as the section scrolls up.
export function TaglineReveal() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActive(total);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = ref.current!.getBoundingClientRect().top;
      // Starts near the bottom of the screen, finishes about a third from the top.
      const progress = (window.innerHeight * 0.85 - top) / (window.innerHeight * 0.55);
      setActive((current) => Math.max(current, Math.round(Math.min(1, Math.max(0, progress)) * total)));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={ref} className="mx-auto max-w-[680px] px-4 py-24 text-center">
      <p className="heading-5 md:heading-3">
        {words.map((line, row) => (
          <span key={row} className="block">
            {line.map((word, column) => {
              const index = words.slice(0, row).flat().length + column;
              return (
                <span
                  key={column}
                  className={`ease-base transition-opacity duration-500 ${index < active ? "opacity-100" : "opacity-30"}`}
                >
                  {word}{" "}
                </span>
              );
            })}
          </span>
        ))}
      </p>
    </section>
  );
}

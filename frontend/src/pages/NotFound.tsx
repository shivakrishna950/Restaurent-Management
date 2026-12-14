import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";

export function NotFound() {
  return (
    <main className="mx-auto flex max-w-[680px] flex-col items-center gap-4 px-4 py-24 text-center">
      <Logo />
      <h1 className="heading-3">That page is not on the menu</h1>
      <p className="body-3 text-stone-600">Check the address, or go back to the start.</p>
      <Link to="/" className="btn-lg">
        Go to home page
      </Link>
    </main>
  );
}

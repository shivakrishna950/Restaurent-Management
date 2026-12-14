import { Link } from "react-router-dom";
import { appName } from "./Logo";

export const repoUrl = "https://github.com/shivakrishna950/Restaurent-Management";

export function Footer() {
  return (
    <footer className="caption-2 mx-auto flex w-full max-w-5xl flex-wrap items-center gap-4 px-4 py-8 text-stone-600">
      <span className="mr-auto">{appName}, in development</span>
      <Link to="/privacy" className="link">
        Privacy
      </Link>
      <Link to="/terms" className="link">
        Terms
      </Link>
      <Link to="/login" className="link">
        Sign in
      </Link>
      <a href={repoUrl} className="link">
        Source code
      </a>
    </footer>
  );
}

import { Link } from "react-router-dom";

export const appName = "Restaurant Management";

export function Logo() {
  return (
    <Link to="/" className="title-3 flex items-center gap-2 whitespace-nowrap">
      <img src="/favicon.svg" alt="" className="size-6" />
      {appName}
    </Link>
  );
}

import { Link, useLocation } from "react-router-dom";
import { Compass, Home } from "lucide-react";
import { actionLinkClasses } from "../utils/actionStyles";

export function NotFoundPage() {
  const location = useLocation();
  return (
    <div className="min-h-[60vh] flex items-center justify-center py-10">
      <div className="max-w-lg text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-muted text-cyan border border-cyan/10">
          <Compass size={30} />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan mb-3">404</p>
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-cloud">Page not found</h1>
        <p className="mt-3 text-sm leading-7 text-cloud-dim">
          The page <span className="text-cloud-muted font-mono">{location.pathname}</span> doesn't exist or was moved.
          Use the navigation to get back to the workspace.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className={actionLinkClasses}>
            <Home size={16} />
            Go to dashboard
          </Link>
          <Link to="/docs" className={actionLinkClasses}>
            View docs
          </Link>
        </div>
      </div>
    </div>
  );
}

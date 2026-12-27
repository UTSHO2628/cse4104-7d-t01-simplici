import { Component } from "react";
import { translate } from "../context/LanguageContext.jsx";

// Last safety net: an unexpected error in a page shows a message instead of a blank screen.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[ui] unexpected error", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const lang = document.documentElement.lang === "bn" ? "bn" : "en";
    return (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-bold">{translate(lang, "errors.UNKNOWN")}</h1>
        <p className="max-w-md text-muted">{translate(lang, "errors.pageCrashed")}</p>
        <button type="button" onClick={() => window.location.assign("/")} className="mt-2 h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-dark">
          {translate(lang, "common.backHome")}
        </button>
      </div>
    );
  }
}

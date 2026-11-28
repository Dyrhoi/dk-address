/**
 * The in-page half of the browser tests: mounts the scenario named in `?scenario=` and
 * tells the test (via `window.__scenarioReady`) once React has committed it.
 */
import { Component, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    __scenarioReady?: boolean;
    __scenarioError?: string;
  }
}

export type Scenarios = Record<string, () => ReactNode>;

function Ready({ children }: { children: ReactNode }) {
  useEffect(() => {
    window.__scenarioReady = true;
  }, []);
  return children;
}

/** Shows a render error as `[data-scenario-error]`, so tests can assert on it. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch() {
    window.__scenarioReady = true;
  }

  override render() {
    return this.state.error ? (
      <pre data-scenario-error="">{this.state.error.message}</pre>
    ) : (
      this.props.children
    );
  }
}

export function mountScenarios(scenarios: Scenarios): void {
  const name = new URLSearchParams(location.search).get("scenario") ?? "";
  const root =
    document.getElementById("root") ?? document.body.appendChild(document.createElement("div"));
  const scenario = scenarios[name];
  if (!scenario) {
    window.__scenarioError = `Unknown scenario "${name}". Known: ${Object.keys(scenarios).join(", ")}`;
    root.textContent = window.__scenarioError;
    return;
  }
  createRoot(root).render(
    <ErrorBoundary>
      <Ready>{scenario()}</Ready>
    </ErrorBoundary>,
  );
}

import { Component, type ReactNode } from "react";

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#F7F4EB] px-6 text-center text-[#1C241F]">
          <div>
            <h1 className="font-display text-3xl">Something interrupted SawmTrack</h1>
            <p className="mt-3 text-sm text-[#5C6B63]">Reload the page to continue. Your last saved records stay on this device.</p>
            <button
              type="button"
              className="mt-5 rounded-full bg-[#174C3C] px-4 py-2.5 text-sm text-[#F7F4EB]"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

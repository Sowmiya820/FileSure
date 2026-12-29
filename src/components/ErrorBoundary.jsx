import { Component } from "react";
import ErrorState from "./ErrorState";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Keep logging for local debugging; swap for a sink if needed.
    console.error("Dashboard ErrorBoundary caught error:", error, info);
  }

  handleReset = () => {
    this.setState({ error: null });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.error) {
      return (
        <ErrorState
          title="Dashboard rendering error"
          message="An unexpected UI error occurred while rendering the filings dashboard."
          details={this.state.error?.message || String(this.state.error)}
          onResetSample={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}
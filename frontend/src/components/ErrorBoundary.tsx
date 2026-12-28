import React from 'react';

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-gray-800 p-6 text-center">
          <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
          <p>Please check your configuration or try again later.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

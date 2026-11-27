import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** 画面の表示中に予期しないエラーが起きても、アプリ全体が真っ白にならないようにする */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    // ポイントは保存済みなので、ここでは消さない
    return (
      <main style={{ textAlign: 'center', paddingTop: 80 }}>
        <p style={{ fontSize: '1.6rem', fontWeight: 700 }}>もういちど ひらいてね</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          style={{
            minHeight: 60,
            padding: '0 32px',
            border: 'none',
            borderRadius: 20,
            background: 'var(--primary)',
            color: '#fff',
            fontSize: '1.3rem',
            fontWeight: 700,
          }}
        >
          さいしょから
        </button>
      </main>
    );
  }
}

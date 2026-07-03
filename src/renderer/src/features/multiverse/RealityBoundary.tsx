import { Component, type ReactNode } from 'react'
import { useUiStore } from '@/stores/ui-store'

interface RealityBoundaryProps {
  readonly realityName: string
  readonly children: ReactNode
}

interface RealityBoundaryState {
  readonly failed: boolean
}

/**
 * The Multiverse's safety net: if a reality crashes while mounting or
 * running, revert to Aether and say so — never leave the user stuck in a
 * black void.
 */
export class RealityBoundary extends Component<RealityBoundaryProps, RealityBoundaryState> {
  override state: RealityBoundaryState = { failed: false }

  static getDerivedStateFromError(): RealityBoundaryState {
    return { failed: true }
  }

  override componentDidCatch(error: Error): void {
    console.error(`[multiverse] ${this.props.realityName} failed to render:`, error)
    const ui = useUiStore.getState()
    ui.showToast(`${this.props.realityName} failed to load — returned to Aether`)
    if (ui.mode !== 'aether') ui.switchMode('aether')
  }

  override componentDidUpdate(prev: RealityBoundaryProps): void {
    if (prev.realityName !== this.props.realityName && this.state.failed) {
      this.setState({ failed: false })
    }
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}

/** Bottom-center glass toast for system messages. */
export function Toast(): React.JSX.Element | null {
  const toast = useUiStore((state) => state.toast)
  if (toast === null) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="material-crystal pointer-events-none fixed bottom-8 left-1/2 z-[95] -translate-x-1/2 rounded-full px-5 py-2.5 text-[13px] text-vela-white/90"
    >
      {toast}
    </div>
  )
}

/**
 * ConnectionIndicator
 * ────────────────────
 * A slim banner that slides down from the top when the user goes offline
 * or WhatsApp is reconnecting.
 *
 * When online and connected → invisible.
 * When offline             → red banner "No internet connection"
 * When reconnecting        → amber banner "Reconnecting…"
 */

export type ConnectionStatus = 'online' | 'offline' | 'reconnecting'

interface ConnectionIndicatorProps {
  status: ConnectionStatus
}

const MESSAGES: Record<ConnectionStatus, string | null> = {
  online: null,
  offline: '⚠ No internet connection',
  reconnecting: '↻ Reconnecting…'
}

export function ConnectionIndicator({ status }: ConnectionIndicatorProps) {
  const message = MESSAGES[status]

  return (
    <div
      className={`connection-indicator ${status}`}
      role="status"
      aria-live="polite"
      aria-label={message ?? undefined}
    >
      {message}
    </div>
  )
}

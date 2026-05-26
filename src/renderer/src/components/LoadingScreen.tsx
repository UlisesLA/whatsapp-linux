/**
 * LoadingScreen
 * ─────────────
 * Shown while the webview is loading WhatsApp Web.
 * Fades out once the webview fires 'dom-ready'.
 *
 * Uses only CSS + inline SVG – zero external dependencies.
 */

interface LoadingScreenProps {
  visible: boolean
}

export function LoadingScreen({ visible }: LoadingScreenProps) {
  return (
    <div className={`loading-screen${visible ? '' : ' hidden'}`} aria-hidden={!visible}>
      {/* WhatsApp logo mark */}
      <svg
        className="loading-logo"
        viewBox="0 0 56 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="WhatsApp"
      >
        <rect width="56" height="56" rx="16" fill="#00a884" fillOpacity="0.15" />
        <path
          d="M28 9C17.507 9 9 17.507 9 28c0 3.36.918 6.51 2.52 9.207L9 47l10.09-2.485A19 19 0 0 0 28 47c10.493 0 19-8.507 19-19S38.493 9 28 9Z"
          fill="#00a884"
        />
        <path
          d="M22.5 19.5c-.5-1.1-1.025-1.12-1.5-1.14-.39-.017-.83-.016-1.27-.016-.44 0-1.16.165-1.77.825-.61.66-2.33 2.277-2.33 5.554s2.385 6.44 2.715 6.882c.33.44 4.565 7.27 11.23 9.9 5.56 2.093 6.695 1.677 7.9 1.572 1.205-.105 3.885-1.589 4.43-3.124.547-1.534.547-2.848.383-3.124-.165-.274-.605-.44-1.267-.77-.66-.33-3.886-1.919-4.49-2.138-.604-.22-1.044-.33-1.484.33-.44.66-1.703 2.138-2.087 2.578-.385.44-.77.495-1.43.165-.66-.33-2.785-1.027-5.307-3.278-1.963-1.75-3.289-3.91-3.673-4.57-.385-.66-.04-1.017.29-1.345.297-.296.66-.77.99-1.155.33-.385.44-.66.66-1.1.22-.44.11-.825-.055-1.155-.165-.33-1.453-3.61-2.03-4.93Z"
          fill="white"
        />
      </svg>

      {/* Spinner */}
      <svg
        className="loading-spinner"
        viewBox="0 0 56 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <circle
          cx="28"
          cy="28"
          r="24"
          stroke="var(--wa-border)"
          strokeWidth="3"
          fill="none"
        />
        <circle
          cx="28"
          cy="28"
          r="24"
          strokeWidth="3"
          fill="none"
        />
      </svg>

      <p className="loading-text">Connecting to WhatsApp…</p>
    </div>
  )
}

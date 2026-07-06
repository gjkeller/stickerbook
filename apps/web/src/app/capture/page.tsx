import CaptureFlow from "./CaptureFlow";

/**
 * /capture — the real getUserMedia capture flow + ceremony (workstream 02).
 * All the interactive work lives in the client component; this server wrapper
 * just sets the full-viewport dark theater shell.
 */
export default function CapturePage() {
  return <CaptureFlow />;
}

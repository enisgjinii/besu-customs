import type { DesignerState } from "./types";
import { buildOrderBreakdown } from "./order-pricing";

export interface ConfirmationResult {
  ok: boolean;
  simulated?: boolean;
  error?: string;
}

// Legacy client adapter retained for compatibility. The endpoint now requires
// server authorization and is no longer called from the storefront cart flow.
export async function sendOrderConfirmation(
  state: DesignerState,
): Promise<ConfirmationResult> {
  const breakdown = buildOrderBreakdown(state, "sublimated");

  try {
    const response = await fetch("/api/designer/order-confirmation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: state.customer.name.trim(),
        customerEmail: state.customer.email.trim(),
        customerPhone: state.customer.phone.trim(),
        customerNotes: state.customer.notes.trim(),
        teamName: state.teamName.trim(),
        sport: state.sport,
        garmentType: state.garmentType,
        designId: state.designId,
        colors: state.colors,
        method: breakdown.method,
        roster: state.roster.map((p) => ({
          name: p.name.trim(),
          number: p.number.trim(),
          topSize: p.topSize,
          shortsSize: p.shortsSize,
          quantity: p.quantity,
        })),
        totalPieces: breakdown.totalQuantity,
        grandTotal: breakdown.grandTotal,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      messageId?: string;
      simulated?: boolean;
      error?: string;
    };

    if (!response.ok) {
      return { ok: false, error: data.error || "Could not send the confirmation email." };
    }

    return { ok: true, simulated: Boolean(data.simulated) };
  } catch {
    return { ok: false, error: "Could not send the confirmation email." };
  }
}

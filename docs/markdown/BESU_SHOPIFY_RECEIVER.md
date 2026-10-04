# Shopify designer receiver

Deploy this logic in the storefront theme containing the designer iframe. Replace `APP_ORIGIN` with its exact HTTPS origin and `designerFrame` with the actual iframe reference. Configure `NEXT_PUBLIC_SHOPIFY_PARENT_ORIGIN` to the storefront's exact HTTPS origin. The historical store is `c3e270-bf.myshopify.com`; verify the storefront and custom domain independently before deployment.

```js
const APP_ORIGIN = "https://<designer-domain>";
const designerFrame = document.querySelector("iframe[data-besu-designer]");
let pending = false;
window.addEventListener("message", async (event) => {
  if (event.origin !== APP_ORIGIN || event.source !== designerFrame?.contentWindow) return;
  if (event.data?.type !== "besu:checkout") return;
  const reply = (ok, error) => event.source.postMessage({ type: "besu:checkout:ack", ok, error }, APP_ORIGIN);
  if (pending) { reply(false, "A cart update is already in progress."); return; }
  const payload = event.data.payload;
  if (!payload || !Array.isArray(payload.items) || !payload.items.length || payload.items.length > 400) {
    reply(false, "The order details are invalid."); return;
  }
  // Also validate IDs against the store's allowed BESU variant set.
  const items = payload.items.map((item) => ({ id: item.variant_id, quantity: item.quantity, properties: item.properties }));
  if (items.some((item) => !Number.isSafeInteger(item.id) || item.id <= 0 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999 || !item.properties || typeof item.properties !== "object")) {
    reply(false, "The selected sizes or quantities are invalid."); return;
  }
  pending = true;
  try {
    const response = await fetch(`${window.Shopify.routes.root}cart/add.js`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }), signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error("The store could not add these items. Check availability and try again.");
    await response.json();
    reply(true);
    location.assign(`${window.Shopify.routes.root}checkout`);
  } catch (error) {
    reply(false, error instanceof Error ? error.message : "The cart could not be updated.");
  } finally { pending = false; }
});
```

ACK only after a successful Shopify cart response. Never filter out invalid components and acknowledge a partial kit. Ignore messages from other frames/origins. This sample preserves existing cart contents; do not blindly obey client `replaceCart` and clear unrelated items. Shopify remains authoritative for inventory and actual checkout pricing. Catalog bundle estimates do not themselves apply a Shopify discount: configure the matching bundle/discount mechanism in the store and verify the cart total before launch.

Validate the actual variants, basket total, artwork retrieval, cart errors, missing receiver and redirect on the deployed storefront. A local ACK harness does not prove this receiver has been deployed or that an order has been paid.

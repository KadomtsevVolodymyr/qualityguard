import { useState, type ChangeEvent, type FormEvent } from "react";
import { placeOrder } from "../api/client";
import { useCart } from "../cart/CartContext";
import { Modal } from "../components/Modal";

type CheckoutForm = { email: string; address: string; city: string; postalCode: string; cardToken: string };

const emptyForm: CheckoutForm = { email: "", address: "", city: "", postalCode: "", cardToken: "" };

export function CheckoutPage() {
  const { items, remove, totalCents } = useCart();
  const [form, setForm] = useState<CheckoutForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const update = (field: keyof CheckoutForm) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await placeOrder({
        ...form,
        items: items.map((item) => ({ id: item.id, quantity: item.quantity })),
      });
      setMessage(`Order ${result.orderId} placed.`);
    } catch {
      setError("Order could not be placed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Checkout</h1>
      {items.length === 0 && <p>Your cart is empty.</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name} x {item.quantity}
            <button type="button" aria-label={`Remove ${item.name}`} onClick={() => remove(item.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <p>Total: {(totalCents / 100).toFixed(2)} USD</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="co-email">Email</label>
        <input id="co-email" name="email" type="email" autoComplete="email" value={form.email} onChange={update("email")} required />
        <label htmlFor="co-address">Address</label>
        <input id="co-address" name="address" autoComplete="street-address" value={form.address} onChange={update("address")} required />
        <label htmlFor="co-city">City</label>
        <input id="co-city" name="city" autoComplete="address-level2" value={form.city} onChange={update("city")} required />
        <label htmlFor="co-postal">Postal code</label>
        <input id="co-postal" name="postalCode" autoComplete="postal-code" value={form.postalCode} onChange={update("postalCode")} required />
        <label htmlFor="co-card">Payment token</label>
        <input id="co-card" name="cardToken" autoComplete="off" value={form.cardToken} onChange={update("cardToken")} required />
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Placing order..." : "Place order"}
        </button>
      </form>
      <Modal title="Order placed" open={message !== null} onClose={() => setMessage(null)}>
        <p>{message}</p>
      </Modal>
    </main>
  );
}

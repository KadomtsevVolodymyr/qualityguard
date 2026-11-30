import { useState, type ChangeEvent, type FormEvent } from "react";
import { placeOrder } from "../api/client";
import { useCart } from "../cart/CartContext";
import { Modal } from "../components/Modal";

type CheckoutForm = { email: string; address: string; city: string; postalCode: string; cardToken: string };

const emptyForm: CheckoutForm = { email: "", address: "", city: "", postalCode: "", cardToken: "" };

export function CheckoutPage() {
  const { items, remove, totalCents } = useCart();
  const [form, setForm] = useState<CheckoutForm>(emptyForm);
  const [message, setMessage] = useState<string | null>(null);

  const update = (field: keyof CheckoutForm) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await placeOrder({
      ...form,
      items: items.map((item) => ({ id: item.id, quantity: item.quantity })),
    });
    setMessage(`Order ${result.orderId} placed.`);
  }

  return (
    <main>
      <h1>Checkout</h1>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name} x {item.quantity}
            <button type="button" onClick={() => remove(item.id)}>×</button>
          </li>
        ))}
      </ul>
      <p>Total: {(totalCents / 100).toFixed(2)} USD</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="co-email">Email</label>
        <input id="co-email" name="email" type="email" value={form.email} onChange={update("email")} required />
        <label htmlFor="co-address">Address</label>
        <input id="co-address" name="address" value={form.address} onChange={update("address")} required />
        <label htmlFor="co-city">City</label>
        <input id="co-city" name="city" value={form.city} onChange={update("city")} required />
        <label htmlFor="co-postal">Postal code</label>
        <input id="co-postal" name="postalCode" value={form.postalCode} onChange={update("postalCode")} required />
        <label htmlFor="co-card">Payment token</label>
        <input id="co-card" name="cardToken" value={form.cardToken} onChange={update("cardToken")} required />
        <button type="submit">Place order</button>
      </form>
      <Modal title="Order placed" open={message !== null} onClose={() => setMessage(null)}>
        <p>{message}</p>
      </Modal>
    </main>
  );
}

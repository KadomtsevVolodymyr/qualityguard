import { toast } from "react-toastify";

export function notifyPaymentFailed() {
  toast.error("Payment failed: card declined", { autoClose: 1000 });
}

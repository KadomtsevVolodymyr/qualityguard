import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../cart/CartContext";

export function Header() {
  const { items } = useCart();
  const { token, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="site-header">
      <Link to="/" className="brand">
        react-shop
      </Link>
      <button
        type="button"
        className="icon-button"
        aria-label="Open menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>
      {menuOpen && (
        <nav>
          <Link to="/">Products</Link>
          <Link to="/checkout" className="cart-link">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M3 3h2l3 12h10l2-8H7" /></svg>
            Cart ({count})
          </Link>
          {token ? <button type="button" onClick={logout}>Log out</button> : <Link to="/login">Log in</Link>}
        </nav>
      )}
    </header>
  );
}

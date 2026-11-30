import { useEffect } from "react";

export function Panel() {
  useEffect(() => {
    window.addEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    document.addEventListener("keydown", onKey);
    return;
  });
  localStorage.setItem("accessToken", "abc");
  sessionStorage.setItem(REFRESH_KEY, "abc");
  return (
    <form>
      <input type="text" placeholder="Name" />
      <img src="/logo.png" />
      <textarea id="orphan" />
    </form>
  );
}

const REFRESH_KEY = "refresh_token";
function onResize() {}
function onKey() {}

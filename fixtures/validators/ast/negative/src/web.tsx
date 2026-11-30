import { useEffect, useState } from "react";

export function Panel({ props }: { props: object }) {
  const [value, setValue] = useState("");
  useEffect(() => {
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    document.addEventListener("keydown", onKey, { signal: controller.signal });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    window.addEventListener("load", onResize, { once: true });
  }, []);
  localStorage.setItem("theme", "dark");
  localStorage.setItem("tokenizer-mode", "x");
  sessionStorage.setItem("csrf-token", "x");
  const memory = new Map<string, string>();
  memory.set("accessToken", "abc");
  return (
    <form>
      <label htmlFor="name">Name</label>
      <input id="name" type="text" value={value} onChange={(e) => setValue(e.target.value)} />
      <label>
        Email
        <input type="email" />
      </label>
      <input aria-label="Search" type="search" />
      <input type="hidden" name="csrf" />
      <input {...props} />
      <select aria-labelledby="x" />
      <img src="/logo.png" alt="Logo" />
      <img src="/divider.png" alt="" />
      <img src="/bg.png" role="presentation" />
      <img {...props} />
    </form>
  );
}

function onResize() {}
function onKey() {}

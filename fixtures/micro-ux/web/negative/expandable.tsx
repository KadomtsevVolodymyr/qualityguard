import { useState } from "react";

export function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p style={open ? undefined : { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {text}
      </p>
      <button type="button" onClick={() => setOpen(!open)}>
        {open ? "Show less" : "Show full description"}
      </button>
    </div>
  );
}

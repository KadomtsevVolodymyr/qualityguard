import type { ReactNode } from "react";

type ModalProps = { title: string; open: boolean; onClose: () => void; children: ReactNode };

export function Modal({ title, open, onClose, children }: ModalProps) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="modal" onClick={(event) => event.stopPropagation()}>
        <h2>{title}</h2>
        {children}
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

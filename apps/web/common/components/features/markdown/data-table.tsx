import type { ReactNode } from "react";

interface DataTableProps {
  children?: ReactNode;
}

/** A wide table scrolls in its own box, so the page never scrolls sideways. */
export const DataTable = ({ children }: DataTableProps) => (
  <div className="overflow-x-auto">
    <table className="w-full border-collapse">{children}</table>
  </div>
);

import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-standalone min-h-screen bg-[#f6f7f9] text-slate-900">
      <style>{`
        .admin-standalone ~ header,
        body:has(.admin-standalone) > header,
        body:has(.admin-standalone) > div > header,
        body:has(.admin-standalone) > footer,
        body:has(.admin-standalone) > div > footer {
          display: none !important;
        }
      `}</style>
      {children}
    </div>
  );
}

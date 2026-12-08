import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import logoUrl from "../assets/logo.svg";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#123B65]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Portal
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F9D91] bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Secure Session Auth
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] px-6 py-5 text-white flex items-center gap-3.5">
            <img
              src={logoUrl}
              alt="Cooperative Connect Logo"
              className="h-10 w-10 rounded-xl bg-white/10 p-1 shrink-0"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight">{title}</h1>
              {subtitle ? (
                <p className="text-xs text-slate-200 mt-0.5">{subtitle}</p>
              ) : null}
            </div>
          </div>

          <div className="p-6 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

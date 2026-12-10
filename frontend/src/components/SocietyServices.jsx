import { CheckCircle2 } from "lucide-react";

export default function SocietyServices({ services = [] }) {
  if (!services || services.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        No verified society services recorded yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {services.map((srv) => (
        <div
          key={srv.id || srv.service_name}
          className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-3.5 flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-[#0F9D91] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-[#123B65]">{srv.service_name}</p>
            {srv.service_description ? (
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {srv.service_description}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BotMessageSquare,
  Building2,
  Calculator,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Info,
  Landmark,
  PiggyBank,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { fetchSchemes } from "../services/schemeService";

const LITERACY_MODULES = [
  {
    title: "1. Savings & Household Farm Budgeting",
    icon: PiggyBank,
    summary:
      "Separate farm working expenses (seeds, inputs, labor) from household spending, build an emergency reserve across harvest cycles, and track seasonal cash flows.",
    points: [
      "Track input costs vs expected harvest realization.",
      "Set aside a fixed portion of cooperative sales receipts into a recurring or thrift deposit.",
    ],
    prompt: "How can farmers plan seasonal budgets and savings with a cooperative society?",
  },
  {
    title: "2. Simple vs Compound Interest Concepts",
    icon: Calculator,
    summary:
      "Simple interest grows only on the original principal, whereas compound interest accrues on principal plus accumulated prior interest.",
    points: [
      "Always check compounding frequency (monthly, quarterly, annual) on both deposits and credit accounts.",
      "Use the interactive educational calculator below to compare simple vs compound growth safely.",
    ],
    prompt: "Explain the difference between simple interest and compound interest in plain words.",
  },
  {
    title: "3. Cooperative Banking Fundamentals",
    icon: Building2,
    summary:
      "Understand the three-tier rural cooperative structure: village Primary Agricultural Credit Societies (PACS), District Central Cooperative Banks (DCCBs), and State Cooperative Banks.",
    points: [
      "Members buy nominal share capital and participate democratically in General Body oversight.",
      "Verify whether a society or bank is registered and licensed by the Registrar / RBI where banking applies.",
    ],
    prompt: "Explain how PACS, DCCB, and cooperative banks serve rural members.",
  },
  {
    title: "4. Loans, Collateral & Responsible Repayment",
    icon: CreditCard,
    summary:
      "Compare formal cooperative/bank credit with informal high-interest borrowing, understand amortization schedules, and avoid defaulting on seasonal dues.",
    points: [
      "Read loan sanction letters carefully for processing fees, repayment dates, and overdue penalties.",
      "Repaying crop loans on schedule preserves eligibility for interest subvention and renewal limits.",
    ],
    prompt: "What should a borrower check before taking an agricultural or cooperative loan?",
  },
  {
    title: "5. Digital Banking & Financial Fraud Awareness",
    icon: ShieldAlert,
    summary:
      "Protect bank accounts, UPI IDs, and cooperative deposits against phishing links, screen-sharing scams, fake loan apps, and unauthorized OTP requests.",
    points: [
      "NEVER share PINs, passwords, CVV, or SMS OTPs with any caller claiming to be from a bank or government portal.",
      "Verify official websites (.gov.in / .org.in) before submitting financial information.",
    ],
    prompt: "Share essential tips to protect rural bank and UPI users from digital fraud.",
  },
];

export default function FinancialLiteracyPage() {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState([]);

  // Educational Calculator State (user-entered hypothetical values; never claims actual bank rates)
  const [principal, setPrincipal] = useState("50000");
  const [annualRate, setAnnualRate] = useState("7");
  const [months, setMonths] = useState("12");
  const [calcMode, setCalcMode] = useState("emi"); // "simple" | "compound" | "emi"

  useEffect(() => {
    fetchSchemes()
      .then((res) => setSchemes((res?.schemes || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  const p = Math.max(0, Number(principal) || 0);
  const rAnnual = Math.max(0, Number(annualRate) || 0);
  const mCount = Math.max(1, Math.min(360, Math.round(Number(months) || 12)));
  const years = mCount / 12;

  const simpleInterest = (p * rAnnual * years) / 100;
  const compoundAmount = p * Math.pow(1 + rAnnual / 100 / 12, mCount);
  const compoundInterest = Math.max(0, compoundAmount - p);

  const monthlyRate = rAnnual / 12 / 100;
  let monthlyEmi = p / mCount;
  if (monthlyRate > 0) {
    const factor = Math.pow(1 + monthlyRate, mCount);
    monthlyEmi = (p * monthlyRate * factor) / (factor - 1);
  }
  const totalEmiPayment = monthlyEmi * mCount;
  const totalEmiInterest = Math.max(0, totalEmiPayment - p);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#0F9D91]">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Financial Literacy &amp; Cooperative Banking Education
            </h1>
            <p className="mt-1 max-w-3xl text-xs sm:text-sm text-slate-200 leading-relaxed">
              Practical education on household farm budgeting, simple vs compound interest, cooperative banking, safe borrowing, fraud protection, and verified government financial schemes.
            </p>
          </div>
        </div>
      </section>

      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Educational Disclaimer:</strong> Content and sample calculations below are strictly for financial education — they do not constitute personalized investment/loan advice, and illustrative figures do not represent any bank&apos;s current tariff or rate. Verify official interest rates and terms directly with your cooperative bank or branch.
        </span>
      </div>

      {/* 5 Core Educational Pillars */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {LITERACY_MODULES.map(({ title, icon: Icon, summary, points, prompt }) => (
          <div
            key={title}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <div className="space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold text-[#123B65]">{title}</h2>
              <p className="text-xs leading-relaxed text-slate-600">{summary}</p>
              <ul className="space-y-1 text-xs text-slate-700">
                {points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F9D91] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() =>
                  navigate("/assistant", {
                    state: { initialPrompt: prompt },
                  })
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:text-[#0b7d73]"
              >
                <BotMessageSquare className="h-4 w-4" />
                <span>Ask AI Assistant About This Topic</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 6. Interactive Educational Financial Calculator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#0F9D91]" />
            <div>
              <h2 className="text-base font-bold text-[#123B65]">
                Educational Interest &amp; Repayment Calculator
              </h2>
              <p className="text-xs text-slate-500">
                Enter your own sample principal, illustrative annual rate (%), and duration (months)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              ["emi", "Monthly Loan EMI"],
              ["simple", "Simple Interest"],
              ["compound", "Compound Interest"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCalcMode(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  calcMode === key
                    ? "bg-[#123B65] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Principal Amount (Rs.)
            </label>
            <input
              type="number"
              min="0"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Illustrative Annual Rate (% p.a.)
            </label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.25"
              value={annualRate}
              onChange={(e) => setAnnualRate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Duration (Months)
            </label>
            <input
              type="number"
              min="1"
              max="360"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-[#F5F7FA] border border-slate-200 p-4">
          {calcMode === "emi" ? (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Illustrative Monthly EMI
                </p>
                <p className="text-xl font-bold text-[#123B65] mt-1">
                  Rs. {monthlyEmi.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Total Interest Payable
                </p>
                <p className="text-xl font-bold text-[#0F9D91] mt-1">
                  Rs. {totalEmiInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Total Repayment
                </p>
                <p className="text-xl font-bold text-slate-800 mt-1">
                  Rs. {totalEmiPayment.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
          ) : calcMode === "simple" ? (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Principal
                </p>
                <p className="text-xl font-bold text-[#123B65] mt-1">
                  Rs. {p.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Simple Interest
                </p>
                <p className="text-xl font-bold text-[#0F9D91] mt-1">
                  Rs. {simpleInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Maturity Amount
                </p>
                <p className="text-xl font-bold text-slate-800 mt-1">
                  Rs. {(p + simpleInterest).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Principal
                </p>
                <p className="text-xl font-bold text-[#123B65] mt-1">
                  Rs. {p.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Compound Interest (Monthly)
                </p>
                <p className="text-xl font-bold text-[#0F9D91] mt-1">
                  Rs. {compoundInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Compounded Maturity
                </p>
                <p className="text-xl font-bold text-slate-800 mt-1">
                  Rs. {compoundAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 7. Verified Government Financial Assistance Integration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#0F9D91]" />
            <span>Government Credit &amp; Financial Assistance Schemes</span>
          </h2>
          <Link
            to="/schemes"
            className="text-xs font-semibold text-[#0F9D91] hover:underline"
          >
            Browse All Verified Schemes &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schemes.map((sch) => (
            <div
              key={sch.scheme_id}
              className="rounded-xl border border-slate-200/80 bg-[#F5F7FA] p-4 space-y-1.5"
            >
              <Link
                to={`/schemes/${sch.scheme_id}`}
                className="text-xs font-bold text-[#123B65] hover:text-[#0F9D91] hover:underline"
              >
                {sch.name}
              </Link>
              <p className="text-xs text-slate-600 line-clamp-2">
                {sch.short_description}
              </p>
              <a
                href={sch.official_portal_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F9D91] hover:underline"
              >
                Official Portal
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

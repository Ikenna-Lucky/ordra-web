import { ArrowRight, LockKeyhole, Play, ShieldCheck } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { ControlDeskPreview } from "@/components/control-desk-preview";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f6f1e6] text-[#141611]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between border-b border-[#d6cebc] pb-4">
          <OrdraLogo priority className="h-10 w-auto" />
          <nav aria-label="Primary" className="hidden items-center gap-8 text-sm font-medium text-[#4d5147] md:flex">
            <a href="#control" className="transition hover:text-[#141611]">
              Control desk
            </a>
            <a href="#modules" className="transition hover:text-[#141611]">
              Modules
            </a>
            <a href="#login" className="transition hover:text-[#141611]">
              Demo login
            </a>
          </nav>
          <a
            href="#login"
            className="inline-flex h-10 items-center gap-2 bg-[#141611] px-4 text-sm font-semibold text-[#fff8e7] transition hover:bg-[#2a3024] focus:outline-none focus:ring-2 focus:ring-[#141611] focus:ring-offset-2 focus:ring-offset-[#f6f1e6]"
          >
            Open app
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </header>

        <section id="control" className="grid flex-1 items-stretch gap-5 py-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex min-h-[620px] flex-col justify-between bg-[#fdf8ea] p-5 ring-1 ring-[#d6cebc] sm:p-8 lg:min-h-[680px]">
            <div>
              <p className="inline-flex items-center gap-2 bg-[#d8ff52] px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#141611]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Frontend preview
              </p>
              <h1 className="mt-8 max-w-[11ch] text-6xl font-semibold leading-[0.9] tracking-normal text-[#141611] sm:text-7xl lg:text-8xl">
                Run every handoff before it slips.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[#4d5147]">
                Ordra should open like an operating desk: stock risk, cash pressure, approvals, and customer promises in one decisive flow.
              </p>
            </div>

            <div id="login" className="mt-10 grid gap-3 border-t border-[#d6cebc] pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <p className="text-sm font-semibold text-[#141611]">Demo account</p>
                <p className="mt-2 font-mono text-sm text-[#4d5147]">owner@ordra-demo.test</p>
                <p className="mt-1 font-mono text-sm text-[#4d5147]">password123</p>
              </div>
              <button className="inline-flex h-12 items-center justify-center gap-2 bg-[#007b5f] px-5 text-sm font-semibold text-white transition hover:bg-[#00614d] focus:outline-none focus:ring-2 focus:ring-[#007b5f] focus:ring-offset-2 focus:ring-offset-[#fdf8ea]">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                Sign in locally
              </button>
            </div>
          </div>

          <ControlDeskPreview />
        </section>

        <section id="modules" className="grid gap-3 border-t border-[#d6cebc] py-5 md:grid-cols-4">
          {["Inventory", "Sales", "Purchasing", "Finance"].map((module) => (
            <div key={module} className="grid min-h-28 content-between border border-[#d6cebc] bg-[#fffaf0] p-4">
              <p className="text-lg font-semibold">{module}</p>
              <div className="flex items-center justify-between text-sm text-[#5d6258]">
                <span>Ready for API wiring</span>
                <Play className="h-4 w-4 fill-[#d8ff52] text-[#141611]" aria-hidden="true" />
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

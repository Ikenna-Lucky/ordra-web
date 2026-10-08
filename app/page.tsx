import { ArrowRight, Building2, LockKeyhole, Play, ShieldCheck } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import { OperatingFilm } from "@/components/operating-film";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f1ead7] text-[#141611]">
      <section className="hero-stage">
        <header className="relative z-20 mx-auto flex w-full max-w-[1500px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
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

        <div className="hero-texture" />
        <div className="mx-auto grid min-h-[calc(100svh-76px)] w-full max-w-[1500px] items-center gap-8 px-4 pb-10 pt-4 sm:px-6 lg:grid-cols-[0.82fr_1.18fr] lg:px-8">
          <div className="relative z-10 max-w-3xl py-8">
            <p className="inline-flex items-center gap-2 bg-[#d8ff52] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#141611]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Built for Nigerian operators
            </p>
            <h1 className="mt-7 max-w-[12ch] text-6xl font-semibold leading-[0.88] tracking-normal text-[#141611] sm:text-7xl lg:text-8xl">
              See the work before it becomes wahala.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#3f443a]">
              Ordra turns sales, stock, purchasing, dispatch, and finance handoffs into one operating view, so the next decision is obvious.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#login"
                className="inline-flex h-12 items-center justify-center gap-2 bg-[#141611] px-5 text-sm font-semibold text-[#fff8e7] transition hover:bg-[#2a3024] focus:outline-none focus:ring-2 focus:ring-[#141611] focus:ring-offset-2 focus:ring-offset-[#f1ead7]"
              >
                Open demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#control"
                className="inline-flex h-12 items-center justify-center gap-2 border border-[#9c927b] px-5 text-sm font-semibold text-[#141611] transition hover:bg-[#fff8e7] focus:outline-none focus:ring-2 focus:ring-[#141611] focus:ring-offset-2 focus:ring-offset-[#f1ead7]"
              >
                View control desk
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div id="login" className="mt-10 grid max-w-xl gap-3 border-t border-[#c8bfa8] pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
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

          <OperatingFilm />
        </div>
      </section>

      <section id="control" className="bg-[#141611] px-4 py-5 text-[#fff8e7] sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-[1500px] gap-4 md:grid-cols-[0.8fr_1.2fr]">
          <div className="border border-white/10 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d8ff52]">Control desk</p>
            <h2 className="mt-3 max-w-md text-3xl font-semibold leading-tight">The app starts from what needs attention.</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {["Late approvals", "Stock pressure", "Cash movement"].map((item) => (
              <div key={item} className="border border-white/10 bg-white/[0.06] p-5">
                <p className="text-lg font-semibold">{item}</p>
                <p className="mt-8 text-sm text-[#bfc4b5]">Owner, risk, and next action are visible in one scan.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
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

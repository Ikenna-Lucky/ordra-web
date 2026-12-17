import Link from "next/link";
import { ArrowUpRight, Check, ArrowRight } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import s from "./onboarding.module.css";
export function EntryFrame({
  kind,
  children,
}: {
  kind: "platform" | "invitation";
  children: React.ReactNode;
}) {
  const platform = kind === "platform";
  return (
    <main className={s.entry}>
      <aside className={s.brandPanel}>
        <Link href="/" aria-label="Ordra home" className={s.logo}>
          <OrdraLogo tone="ivory" priority />
        </Link>
        <div className={s.brandStory}>
          <p className={s.eyebrow}>
            {platform ? "Ordra · Platform operations" : "Your Ordra workspace"}
          </p>
          <h1>
            {platform ? (
              <>
                A considered start. <br />
                <em>For every business.</em>
              </>
            ) : (
              <>
                The next chapter <br />
                of your business, <br />
                <em>in one workspace.</em>
              </>
            )}
          </h1>
          <p>
            {platform
              ? "Review the business behind each request. Prepare its workspace. Give the right people a place to begin."
              : "Stock, sales and finance, connected. Your invitation is the first step towards working together."}
          </p>
        </div>
        <ol
          className={s.entrySteps}
          aria-label={
            platform ? "Workspace admission process" : "Invitation progress"
          }
        >
          {(platform
            ? [
                "Review the request",
                "Prepare the workspace",
                "Invite the owner",
              ]
            : [
                "Invitation received",
                "Choose your password",
                "Enter your workspace",
              ]
          ).map((step, index) => (
            <li key={step}>
              <span>
                {!platform && index === 0 ? (
                  <Check size={13} aria-hidden="true" />
                ) : (
                  String(index + 1).padStart(2, "0")
                )}
              </span>
              {step}
              {index < 2 && <ArrowRight size={14} aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <div className={s.brandFoot}>
          <span>Stock. Sales. Purchasing. Finance.</span>
          <span>Ordra</span>
        </div>
      </aside>
      <section className={s.entryBody}>
        <header className={s.entryTop}>
          <span>{platform ? "Platform access" : "Workspace invitation"}</span>
          <Link href={platform ? "/login" : "/"}>
            {platform ? "Looking for your workspace?" : "Visit Ordra"}
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </header>
        <div className={s.formArea}>{children}</div>
        <footer className={s.entryFoot}>
          © {new Date().getFullYear()} Ordra
          <span>
            {platform
              ? "For authorised platform administrators"
              : "Your workspace starts here"}
          </span>
        </footer>
      </section>
    </main>
  );
}

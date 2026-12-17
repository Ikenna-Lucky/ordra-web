import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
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
    <main className={`${s.entry} ${s.workspaceEntry}`}>
      <section className={s.workspaceBrand}>
        <Image
          src="/landing/ordra-first-day-workspace.webp"
          alt="Ordra workspace overview"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 58vw"
          className={s.workspaceImage}
        />
        <div className={s.workspaceShade} />
        <header className={s.workspaceHeader}>
          <Link href="/" aria-label="Ordra home">
            <OrdraLogo
              tone="ivory"
              priority
              className="h-20 w-auto max-[560px]:h-16"
            />
          </Link>
          <Link href="/" className={s.homeLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Home
          </Link>
        </header>
        <div className={s.workspaceStory}>
          <p>
            <ShieldCheck size={16} aria-hidden="true" />
            {platform
              ? "Ordra platform administration"
              : "Your workspace invitation"}
          </p>
          <h1>
            {platform
              ? "A warm welcome starts with you."
              : "Your team’s next chapter starts here."}
          </h1>
          <div>
            {platform
              ? "Review access requests, prepare business workspaces and invite owners to get started."
              : "Set your password to accept your invitation and start working with your team in Ordra."}
          </div>
        </div>
      </section>
      <section className={s.workspaceFormPanel}>
        <div className={s.formArea}>{children}</div>
      </section>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { OrdraLogo } from "@/components/brand/ordra-logo";
import s from "./onboarding.module.css";

const stories = {
  platform: {
    label: "Ordra platform administration",
    title: "A warm welcome starts with you.",
    text: "Review access requests, prepare business workspaces and invite owners to get started.",
  },
  invitation: {
    label: "Your workspace invitation",
    title: "Your team’s next chapter starts here.",
    text: "Set your password to accept your invitation and start working with your team in Ordra.",
  },
  password: {
    label: "Your Ordra account",
    title: "Get back to your work.",
    text: "Your new password works for every Ordra workspace you belong to.",
  },
};

export function EntryFrame({
  kind,
  children,
}: {
  kind: keyof typeof stories;
  children: React.ReactNode;
}) {
  const story = stories[kind];
  return (
    <main className={`${s.entry} ${s.workspaceEntry}`}>
      <section className={s.workspaceBrand}>
        <Image
          src="/landing/ordra-workspace-dashboard.png"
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
            {story.label}
          </p>
          <h1>{story.title}</h1>
          <div>{story.text}</div>
        </div>
      </section>
      <section className={s.workspaceFormPanel}>
        <div className={s.formArea}>{children}</div>
      </section>
    </main>
  );
}

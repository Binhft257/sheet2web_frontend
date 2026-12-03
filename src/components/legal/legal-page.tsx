import type { ReactNode } from "react";
import AppLink from "@/src/components/app-link";
import BrandMark from "@/src/components/common/brand-mark";
import LegalLinks from "./legal-links";
import {
  POLICY_UPDATED_AT,
  POLICY_UPDATED_LABEL,
  SUPPORT_EMAIL,
} from "./site-info";
import styles from "./legal.module.css";

export type LegalSection = {
  id: string;
  title: string;
  content: ReactNode;
};

export function SupportContact() {
  return <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;
}

export function PublicInfoShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.siteHeader}>
        <AppLink
          className={styles.brand}
          href="/about"
          aria-label="Sheet2Web — Giới thiệu"
        >
          <BrandMark />
          <span>Sheet2Web</span>
        </AppLink>
        <AppLink className={styles.signIn} href="/">
          Mở ứng dụng
        </AppLink>
      </header>
      <main id="main-content" className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <LegalLinks />
        <SupportContact />
      </footer>
    </div>
  );
}

export default function LegalPage({
  title,
  description,
  sections,
}: {
  title: string;
  description: string;
  sections: LegalSection[];
}) {
  return (
    <PublicInfoShell>
      <header className={styles.documentHeader}>
        <p className={styles.eyebrow}>Thông tin dịch vụ</p>
        <h1>{title}</h1>
        <p className={styles.description}>{description}</p>
        <p className={styles.updated}>
          Cập nhật:{" "}
          <time dateTime={POLICY_UPDATED_AT}>{POLICY_UPDATED_LABEL}</time>
        </p>
      </header>
      <div className={styles.documentLayout}>
        <nav className={styles.contents} aria-label="Mục lục">
          <h2>Mục lục</h2>
          <ol>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className={styles.document} aria-label={title}>
          {sections.map((section, index) => (
            <section id={section.id} key={section.id}>
              <h2>
                {index + 1}. {section.title}
              </h2>
              {section.content}
            </section>
          ))}
        </article>
      </div>
    </PublicInfoShell>
  );
}

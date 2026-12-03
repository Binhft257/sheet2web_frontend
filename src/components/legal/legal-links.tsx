import AppLink from "@/src/components/app-link";
import styles from "./legal.module.css";

export default function LegalLinks({ newTab = false }: { newTab?: boolean }) {
  const linkProps = newTab
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <nav className={styles.links} aria-label="Thông tin Sheet2Web">
      <AppLink href="/about" {...linkProps}>
        Giới thiệu
      </AppLink>
      <AppLink href="/privacy" {...linkProps}>
        Bảo mật
      </AppLink>
      <AppLink href="/terms" {...linkProps}>
        Điều khoản
      </AppLink>
    </nav>
  );
}

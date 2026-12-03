import type { Metadata } from "next";
import AppLink from "@/src/components/app-link";
import { PublicInfoShell } from "@/src/components/legal/legal-page";
import styles from "@/src/components/legal/legal.module.css";

export const metadata: Metadata = {
  title: "Giới thiệu | Sheet2Web",
  description:
    "Chuyển dữ liệu Google Sheets thành trang web để xem, chia sẻ và nhúng, với quyền truy cập do bạn quản lý.",
};

export default function AboutPage() {
  return (
    <PublicInfoShell>
      <section className={styles.intro}>
        <p className={styles.eyebrow}>Google Sheets → Website</p>
        <h1>Từ bảng tính đến trang web của bạn.</h1>
        <p className={styles.description}>
          Sheet2Web giúp bạn chọn dữ liệu từ Google Sheets, giữ bố cục ô và xuất
          bản thành trang web để chia sẻ. Chọn giao diện, quản lý người xem và
          nhúng bảng vào website khác.
        </p>
        <AppLink className={styles.primaryLink} href="/sign-up">
          Tạo tài khoản
        </AppLink>
      </section>
      <section className={styles.features} aria-label="Chức năng chính">
        <div className={styles.feature}>
          <h2>Kết nối nguồn</h2>
          <p>
            Thêm link Google Sheets công khai hoặc kết nối tài khoản Google để
            dùng bảng tính riêng tư mà tài khoản đó có quyền truy cập.
          </p>
        </div>
        <div className={styles.feature}>
          <h2>Xuất bản và chia sẻ</h2>
          <p>
            Chọn tab hoặc vùng dữ liệu, xem trước và xuất bản. Bạn quyết định
            trang công khai hay riêng tư và ai được xem hoặc chỉnh sửa.
          </p>
        </div>
        <div className={styles.feature}>
          <h2>Cập nhật dữ liệu</h2>
          <p>
            Trang hiển thị bản dữ liệu được đồng bộ từ nguồn. Khi đủ quyền và
            tính năng ghi được bật, bạn có thể lưu thay đổi từ website về Google
            Sheets.
          </p>
        </div>
      </section>
    </PublicInfoShell>
  );
}

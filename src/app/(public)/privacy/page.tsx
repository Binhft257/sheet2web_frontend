import type { Metadata } from "next";
import AppLink from "@/src/components/app-link";
import LegalPage, {
  SupportContact,
  type LegalSection,
} from "@/src/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Chính sách bảo mật | Sheet2Web",
  description:
    "Cách Sheet2Web truy cập, sử dụng, lưu trữ và chia sẻ dữ liệu khi bạn kết nối Google Sheets.",
};

const sections: LegalSection[] = [
  {
    id: "pham-vi",
    title: "Phạm vi áp dụng",
    content: (
      <>
        <p>
          Chính sách này áp dụng cho tài khoản Sheet2Web, nguồn Google Sheets
          được kết nối, các trang dữ liệu đã xuất bản và tính năng chia sẻ,
          nhúng hoặc chỉnh sửa dữ liệu của dịch vụ.
        </p>
        <p>
          Sheet2Web là dịch vụ độc lập, không phải sản phẩm của Google. Người
          quản lý một trang dữ liệu chịu trách nhiệm đối với nội dung đưa lên và
          đối tượng được phép truy cập trang đó. Bạn có thể liên hệ bên vận hành
          Sheet2Web qua <SupportContact />.
        </p>
      </>
    ),
  },
  {
    id: "du-lieu",
    title: "Dữ liệu được xử lý",
    content: (
      <ul>
        <li>
          <strong>Tài khoản:</strong> họ tên, email, thông tin xác thực và trạng
          thái tài khoản. Mật khẩu tài khoản Sheet2Web được băm trước khi lưu
          vào cơ sở dữ liệu.
        </li>
        <li>
          <strong>Kết nối Google:</strong> email, mã định danh tài khoản Google,
          các quyền đã cấp và token phục vụ truy cập Google Sheets. Sheet2Web
          không yêu cầu mật khẩu Google của bạn.
        </li>
        <li>
          <strong>Bảng tính:</strong> URL và mã bảng tính, tên và mã tab, vùng
          dữ liệu, nội dung ô và thông tin bố cục cần để xem trước, xuất bản và
          đồng bộ.
        </li>
        <li>
          <strong>Trang đã xuất bản:</strong> tên trang, lựa chọn giao diện,
          quyền truy cập, liên kết chia sẻ và các bản dữ liệu đã lấy từ nguồn.
        </li>
        <li>
          <strong>Thao tác chỉnh sửa:</strong> tài khoản thực hiện nếu có, địa
          chỉ ô, giá trị cũ và mới, thời gian và kết quả xử lý yêu cầu ghi.
        </li>
        <li>
          <strong>Vận hành:</strong> phiên đăng nhập, mã phiên xem tạm thời,
          trạng thái truy cập và thông tin lỗi cần cho việc cung cấp và bảo vệ
          dịch vụ. Hạ tầng máy chủ có thể ghi nhật ký truy cập, bao gồm địa chỉ
          IP, thời điểm và đường dẫn yêu cầu.
        </li>
      </ul>
    ),
  },
  {
    id: "quyen-google",
    title: "Quyền truy cập Google",
    content: (
      <>
        <p>
          Kết nối Google là lựa chọn để dùng nguồn riêng tư hoặc ghi thay đổi về
          Google Sheets. Nguồn công khai có thể được đọc mà không cần kết nối
          tài khoản Google.
        </p>
        <p>
          Luồng OAuth hiện yêu cầu quyền xác định tài khoản và quyền đọc, chỉnh
          sửa Google Sheets. Quyền Google này có thể áp dụng cho các bảng tính
          tài khoản đã chọn được phép truy cập, không bị giới hạn bởi màn hình
          cấp quyền vào một file duy nhất. Sheet2Web dùng kết nối cho các nguồn
          bạn cấu hình trong dịch vụ.
        </p>
        <p>
          Quyền OAuth không làm tăng quyền của tài khoản trên file nguồn. Việc
          ghi còn phụ thuộc quyền chỉnh sửa file Google Sheets, quyền trong
          Sheet2Web và trạng thái bật tính năng ghi. Cấp quyền Google không tự
          công khai bảng tính của bạn.
        </p>
      </>
    ),
  },
  {
    id: "muc-dich",
    title: "Mục đích sử dụng",
    content: (
      <>
        <p>
          Dữ liệu được dùng để xác thực tài khoản, kết nối nguồn, dựng bản xem
          trước, xuất bản trang, đồng bộ thay đổi, xử lý yêu cầu ghi, kiểm tra
          quyền truy cập, gửi email xác minh hoặc khôi phục tài khoản và xử lý
          lỗi.
        </p>
        <p>
          Thông tin phiên xem giúp hiển thị số phiên đang xem và điều phối đồng
          bộ. Đây là số phiên hoạt động, không phải phép xác định chính xác số
          người khác nhau.
        </p>
        <p>
          Sheet2Web không bán dữ liệu Google, không sử dụng dữ liệu Google để
          quảng cáo hoặc huấn luyện mô hình AI. Việc sử dụng và chuyển dữ liệu
          nhận từ Google API tuân theo{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , bao gồm các yêu cầu Limited Use.
        </p>
      </>
    ),
  },
  {
    id: "chia-se",
    title: "Xuất bản và chia sẻ",
    content: (
      <>
        <p>
          Khi bạn xuất bản ở chế độ công khai, bất kỳ ai có liên kết đều có thể
          xem, sao chép nội dung hoặc nhúng trang vào website khác. Điều này vẫn
          áp dụng nếu bảng tính gốc trên Google đang riêng tư. Hãy kiểm tra vùng
          được chọn và dữ liệu cá nhân trước khi xuất bản.
        </p>
        <p>
          Trang riêng tư được kiểm tra bằng quyền tài khoản hoặc liên kết chia
          sẻ hợp lệ. Người nhận liên kết có thể chuyển tiếp liên kết đó; chủ sở
          hữu cần quản lý quyền và thu hồi liên kết khi cần. Chức năng nhúng
          hiện chỉ dành cho trang công khai và chỉ cho phép xem.
        </p>
        <p>
          Nội dung hàng và cột bị ẩn được loại khỏi dữ liệu xuất bản theo cơ chế
          xử lý của dịch vụ. Không nên coi việc ẩn ô, hàng hoặc cột là biện pháp
          bảo vệ duy nhất cho thông tin bí mật.
        </p>
        <p>
          Dữ liệu cần thiết được xử lý bởi Google, hạ tầng lưu trữ, máy chủ và
          dịch vụ gửi email để vận hành các chức năng tương ứng. Dữ liệu có thể
          được cung cấp khi có nghĩa vụ pháp lý hợp lệ hoặc cần bảo vệ an toàn
          hệ thống. Việc con người truy cập dữ liệu Google được giới hạn theo
          các trường hợp Google cho phép, chẳng hạn khi bạn đồng ý cho hỗ trợ
          một nội dung cụ thể, điều tra sự cố bảo mật hoặc thực hiện nghĩa vụ
          pháp lý.
        </p>
      </>
    ),
  },
  {
    id: "luu-tru",
    title: "Lưu trữ và bảo vệ",
    content: (
      <>
        <p>
          Sheet2Web lưu bản dữ liệu và bố cục trong cơ sở dữ liệu để phục vụ
          người xem. Người xem đọc bản đã lưu, nên nội dung có thể chậm hơn
          Google Sheets. Một số yêu cầu đồng bộ hoặc ghi có thể phải chờ xử lý.
        </p>
        <p>
          Refresh token Google được mã hóa trước khi lưu trong cơ sở dữ liệu.
          Dịch vụ kiểm tra quyền truy cập ở phía máy chủ. Không có phương thức
          lưu trữ hoặc truyền dữ liệu nào bảo đảm an toàn tuyệt đối.
        </p>
        <p>
          Thông tin tài khoản, cấu hình nguồn, bản dữ liệu và lịch sử thao tác
          được giữ khi cần để cung cấp dịch vụ, xử lý lỗi, bảo vệ hệ thống hoặc
          thực hiện nghĩa vụ pháp lý. Xóa trang hay nguồn trong giao diện không
          đồng nghĩa mọi bản ghi liên quan đã được xóa vĩnh viễn ngay lập tức.
          Bạn có thể gửi yêu cầu xóa dữ liệu theo mục dưới đây.
        </p>
      </>
    ),
  },
  {
    id: "trinh-duyet",
    title: "Cookie và trình duyệt",
    content: (
      <>
        <p>
          Sheet2Web sử dụng cookie đăng nhập và bộ nhớ trình duyệt để duy trì
          phiên, lưu một số tùy chọn hiển thị và bản nháp biểu mẫu. Bản nháp
          đăng ký chỉ lưu tên và email; mật khẩu và ô đồng ý điều khoản không
          được lưu trong bản nháp.
        </p>
        <p>
          Bạn có thể xóa cookie và dữ liệu website trong cài đặt trình duyệt.
          Thao tác này có thể đăng xuất tài khoản hoặc xóa các tùy chọn đã lưu.
          Website bên ngoài có nhúng trang Sheet2Web có thể áp dụng cookie và
          chính sách riêng của website đó.
        </p>
      </>
    ),
  },
  {
    id: "ngat-ket-noi",
    title: "Ngắt kết nối Google",
    content: (
      <>
        <p>
          Bạn có thể ngắt kết nối trong phần tài khoản Google của trang Nguồn dữ
          liệu. Thao tác này dừng việc sử dụng kết nối đó cho các yêu cầu tiếp
          theo; yêu cầu đã gửi trước đó có thể vẫn hoàn tất.
        </p>
        <p>
          Để thu hồi quyền ở phía Google, mở{" "}
          <a
            href="https://myaccount.google.com/connections"
            target="_blank"
            rel="noopener noreferrer"
          >
            Các kết nối bên thứ ba trong Tài khoản Google
          </a>{" "}
          và xóa quyền truy cập của Sheet2Web. Nguồn vẫn có thể đọc được công
          khai nếu bạn để file Google ở chế độ công khai.
        </p>
        <p>
          Ngắt kết nối hoặc thu hồi quyền không tự xóa bản đã xuất bản trong
          Sheet2Web và không xóa file Google Sheets. Nếu muốn dừng chia sẻ bản
          đã lưu, hãy thay đổi quyền truy cập hoặc xóa trang tương ứng.
        </p>
      </>
    ),
  },
  {
    id: "yeu-cau-du-lieu",
    title: "Yêu cầu về dữ liệu",
    content: (
      <>
        <p>
          Bạn có thể yêu cầu kiểm tra, sửa thông tin, hạn chế xử lý hoặc xóa tài
          khoản và dữ liệu liên quan bằng cách gửi email tới <SupportContact />.
          Nêu email tài khoản và trang hoặc nguồn cần xử lý; không gửi mật khẩu,
          token Google hay mã xác minh.
        </p>
        <p>
          Bên vận hành có thể yêu cầu thông tin cần thiết để xác minh người yêu
          cầu và phạm vi dữ liệu. Yêu cầu được xem xét theo quyền của bạn và quy
          định áp dụng; trường hợp cần giữ một phần dữ liệu để đáp ứng nghĩa vụ
          pháp lý hoặc bảo vệ hệ thống sẽ được giải thích khi xử lý. Xóa dữ liệu
          trong Sheet2Web không tự xóa file nguồn trên Google hoặc bản sao do
          người khác đã lưu bên ngoài dịch vụ.
        </p>
        <p>
          Nếu thông tin của bạn nằm trong một trang do người khác quản lý, bạn
          có thể liên hệ chủ trang để sửa nguồn và quyền chia sẻ, hoặc gửi liên
          kết trang cho bên vận hành để xem xét.
        </p>
      </>
    ),
  },
  {
    id: "thay-doi",
    title: "Cập nhật chính sách",
    content: (
      <>
        <p>
          Ngày cập nhật được ghi ở đầu trang. Các thay đổi đáng kể về cách sử
          dụng dữ liệu sẽ được thông báo qua giao diện hoặc email khi phù hợp.
          Nếu phát sinh mục đích sử dụng dữ liệu Google mới cần sự đồng ý,
          Sheet2Web sẽ yêu cầu sự đồng ý trước khi áp dụng.
        </p>
        <p>
          Việc sử dụng dịch vụ cũng được mô tả trong{" "}
          <AppLink href="/terms">Điều khoản sử dụng</AppLink>.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Chính sách bảo mật"
      description="Cách Sheet2Web xử lý dữ liệu của bạn và quyền kiểm soát bạn có đối với dữ liệu đó."
      sections={sections}
    />
  );
}

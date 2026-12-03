import type { Metadata } from "next";
import AppLink from "@/src/components/app-link";
import LegalPage, {
  SupportContact,
  type LegalSection,
} from "@/src/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng | Sheet2Web",
  description:
    "Điều kiện sử dụng Sheet2Web để kết nối, xuất bản, chia sẻ và chỉnh sửa dữ liệu Google Sheets.",
};

const sections: LegalSection[] = [
  {
    id: "dich-vu",
    title: "Phạm vi dịch vụ",
    content: (
      <>
        <p>
          Sheet2Web giúp chuyển vùng dữ liệu Google Sheets thành trang web, xem
          trước bố cục, xuất bản, chia sẻ và nhúng trang công khai. Khi được cấp
          quyền và tính năng ghi được bật, người dùng có thể gửi thay đổi từ
          website về bảng tính nguồn.
        </p>
        <p>
          Các điều khoản này áp dụng cho việc sử dụng dịch vụ Sheet2Web. Nếu sử
          dụng thay mặt một tổ chức, bạn cần có quyền đại diện cho tổ chức đó.
          Sheet2Web là dịch vụ độc lập và không đại diện cho Google.
        </p>
      </>
    ),
  },
  {
    id: "tai-khoan",
    title: "Tài khoản và bảo mật",
    content: (
      <>
        <p>
          Bạn có trách nhiệm cung cấp thông tin tài khoản chính xác, bảo vệ mật
          khẩu và sử dụng tài khoản phù hợp với quyền được cấp. Không sử dụng
          tài khoản hoặc kết nối Google của người khác khi chưa được phép.
        </p>
        <p>
          Nếu nghi ngờ tài khoản bị truy cập trái phép, hãy đổi mật khẩu, kiểm
          tra các quyền chia sẻ và liên hệ <SupportContact />. Không gửi mật
          khẩu hoặc token qua email hỗ trợ.
        </p>
      </>
    ),
  },
  {
    id: "noi-dung",
    title: "Nội dung và quyền sử dụng",
    content: (
      <>
        <p>
          Bạn giữ các quyền đối với nội dung của mình. Khi cấu hình nguồn hoặc
          xuất bản trang, bạn cho phép Sheet2Web truy cập, xử lý, lưu bản dữ
          liệu, hiển thị và truyền nội dung trong phạm vi cần để thực hiện các
          chức năng bạn lựa chọn.
        </p>
        <p>
          Bạn cần có quyền sử dụng và chia sẻ dữ liệu nguồn, đồng thời có sự
          đồng ý hoặc căn cứ phù hợp khi xử lý dữ liệu cá nhân của người khác.
          Không đưa nội dung vi phạm pháp luật, quyền sở hữu trí tuệ, quyền
          riêng tư hoặc nghĩa vụ bảo mật lên dịch vụ.
        </p>
      </>
    ),
  },
  {
    id: "cong-khai",
    title: "Xuất bản, chia sẻ và nhúng",
    content: (
      <>
        <p>
          Bạn chịu trách nhiệm chọn đúng vùng dữ liệu và quyền truy cập trước
          khi xuất bản. Một file Google Sheets riêng tư vẫn có thể tạo ra trang
          Sheet2Web công khai nếu bạn chọn chế độ công khai. Người có liên kết
          trang công khai có thể xem, sao chép hoặc nhúng nội dung.
        </p>
        <p>
          Quyền xem, quyền chỉnh sửa và liên kết chia sẻ trong Sheet2Web được
          quản lý riêng với quyền trên file Google. Chỉ cấp quyền chỉnh sửa cho
          người bạn tin cậy. Thu hồi quyền hoặc xóa trang không thể thu hồi các
          bản sao người khác đã tải hoặc lưu bên ngoài dịch vụ.
        </p>
        <p>
          Mã nhúng hiện dành cho trang công khai và chỉ cho phép xem. Người
          nhúng cần bảo đảm việc sử dụng nội dung được phép và cấu hình website
          của mình phù hợp.
        </p>
      </>
    ),
  },
  {
    id: "chinh-sua",
    title: "Kết nối và chỉnh sửa Google Sheets",
    content: (
      <>
        <p>
          Bạn chỉ nên kết nối tài khoản Google mà bạn được phép sử dụng. Quyền
          đọc hoặc ghi thực tế phụ thuộc quyền của tài khoản trên bảng tính, sự
          chấp thuận OAuth, quyền trong Sheet2Web và giới hạn của dịch vụ.
        </p>
        <p>
          Khi chọn “Lưu vào Google Sheets”, bạn yêu cầu ghi các thay đổi đã chọn
          về file nguồn. Kiểm tra nội dung và trạng thái xử lý trước khi tiếp
          tục, đặc biệt khi nhiều người cùng sửa. Yêu cầu có thể phải chờ, bị từ
          chối hoặc cần đối chiếu khi dữ liệu nguồn đã thay đổi.
        </p>
        <p>
          Thông báo tiếp nhận yêu cầu không đồng nghĩa Google đã ghi thành công.
          Nếu kết quả chưa rõ hoặc có lỗi, hãy kiểm tra lại trạng thái và bảng
          tính trước khi gửi lại. Một số loại ô hoặc vùng được bảo vệ không hỗ
          trợ chỉnh sửa qua website.
        </p>
      </>
    ),
  },
  {
    id: "dong-bo",
    title: "Đồng bộ và giới hạn kỹ thuật",
    content: (
      <>
        <p>
          Trang đã xuất bản hiển thị bản dữ liệu được lưu trong Sheet2Web. Đồng
          bộ Google Sheets và tải lại trang là hai quá trình khác nhau; thay đổi
          ở nguồn có thể cần thời gian mới xuất hiện. Tốc độ phụ thuộc trạng
          thái người xem, kết nối, giới hạn yêu cầu và Google.
        </p>
        <p>
          Sheet2Web ưu tiên dữ liệu ô và bố cục được hỗ trợ. Một số thành phần
          của bảng tính, chẳng hạn ảnh, biểu đồ hoặc định dạng đặc biệt, có thể
          không được hiển thị giống bản gốc. Dịch vụ không cam kết hoạt động
          liên tục hoặc đồng bộ tức thời.
        </p>
        <p>
          Bạn nên giữ bản gốc và bản sao phù hợp của dữ liệu quan trọng, đồng
          thời kiểm tra kết quả xuất bản và ghi dữ liệu trước khi sử dụng cho
          công việc có ảnh hưởng lớn.
        </p>
      </>
    ),
  },
  {
    id: "su-dung-hop-le",
    title: "Sử dụng hợp lệ",
    content: (
      <ul>
        <li>
          Không vượt qua kiểm tra phân quyền, khai thác lỗ hổng, phát tán mã độc
          hoặc truy cập dữ liệu không thuộc quyền của mình.
        </li>
        <li>
          Không lạm dụng API, tự động gửi yêu cầu gây quá tải hoặc cố tình vượt
          giới hạn vận hành.
        </li>
        <li>
          Không dùng dịch vụ để lừa đảo, giả mạo, thu thập thông tin trái phép
          hoặc phân phối nội dung vi phạm quyền của người khác.
        </li>
        <li>
          Tuân thủ các điều kiện áp dụng của Google khi sử dụng Google Sheets
          hoặc tài khoản Google thông qua dịch vụ.
        </li>
      </ul>
    ),
  },
  {
    id: "du-lieu-ca-nhan",
    title: "Dữ liệu cá nhân và ngừng sử dụng",
    content: (
      <>
        <p>
          Cách truy cập, sử dụng, lưu trữ, chia sẻ và xử lý yêu cầu về dữ liệu
          được mô tả trong <AppLink href="/privacy">Chính sách bảo mật</AppLink>
          .
        </p>
        <p>
          Bạn có thể dừng sử dụng, quản lý hoặc xóa trang, thu hồi liên kết và
          ngắt kết nối Google bằng các chức năng được cung cấp. Ngắt kết nối
          Google không tự xóa nội dung đã xuất bản. Yêu cầu xóa tài khoản hoặc
          dữ liệu liên quan có thể gửi đến <SupportContact />.
        </p>
      </>
    ),
  },
  {
    id: "van-hanh",
    title: "Vận hành và trách nhiệm",
    content: (
      <>
        <p>
          Dịch vụ có thể cần bảo trì, giới hạn yêu cầu hoặc tạm dừng truy cập để
          xử lý sự cố bảo mật, hành vi lạm dụng hoặc yêu cầu pháp lý hợp lệ. Khi
          phù hợp và có thể thực hiện, bên vận hành sẽ thông báo về thay đổi ảnh
          hưởng đáng kể đến việc sử dụng.
        </p>
        <p>
          Sheet2Web và Google là các dịch vụ riêng biệt. Sự thay đổi quyền
          Google, giới hạn API hoặc gián đoạn phía Google có thể ảnh hưởng việc
          kết nối và đồng bộ.
        </p>
        <p>
          Các điều khoản này không loại trừ quyền bắt buộc của người dùng hoặc
          trách nhiệm không được phép loại trừ theo pháp luật áp dụng. Khi có
          vấn đề, bạn có thể liên hệ để được xem xét và giải quyết.
        </p>
      </>
    ),
  },
  {
    id: "lien-he",
    title: "Thay đổi và liên hệ",
    content: (
      <>
        <p>
          Phiên bản hiện tại được ghi ngày cập nhật ở đầu trang. Thay đổi đáng
          kể sẽ được thông báo qua giao diện hoặc email khi phù hợp; sự đồng ý
          bổ sung sẽ được yêu cầu nếu pháp luật hoặc chính sách Google yêu cầu.
        </p>
        <p>
          Để hỏi về điều khoản, báo nội dung vi phạm hoặc yêu cầu hỗ trợ, liên
          hệ <SupportContact /> và cung cấp liên kết trang có liên quan.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      description="Các điều kiện khi kết nối, xuất bản, chia sẻ và chỉnh sửa dữ liệu qua Sheet2Web."
      sections={sections}
    />
  );
}

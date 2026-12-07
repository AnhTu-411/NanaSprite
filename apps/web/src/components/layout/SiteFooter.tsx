import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
      <div className="ns-wrap py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="h-6 w-6" />
              <span className="font-[family-name:var(--font-display)] text-base font-bold">
                NanaSprite
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--ink-secondary)]">
              Nền tảng giao dịch tài nguyên game kiểm duyệt và dịch vụ thuê Artist
              Commission dành cho lập trình viên Unity, Unreal Engine và Godot.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Khám phá tài nguyên
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
              <li>
                <Link href="/assets?category=3d-models" className="hover:text-[var(--ink-primary)]">
                  3D Models & Characters
                </Link>
              </li>
              <li>
                <Link href="/assets?category=2d-sprites" className="hover:text-[var(--ink-primary)]">
                  2D & Pixel Sprites
                </Link>
              </li>
              <li>
                <Link href="/assets?category=vfx-shaders" className="hover:text-[var(--ink-primary)]">
                  VFX & Shaders
                </Link>
              </li>
              <li>
                <Link href="/assets?category=audio-sfx" className="hover:text-[var(--ink-primary)]">
                  Audio & SFX
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Dịch vụ & Giao dịch
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
              <li>
                <Link href="/commissions" className="hover:text-[var(--ink-primary)]">
                  Thuê Artist Commission
                </Link>
              </li>
              <li>
                <Link href="/assets?onSale=1" className="hover:text-[var(--ink-primary)]">
                  Ưu đãi & Voucher
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[var(--ink-primary)]">
                  Giỏ hàng & Thanh toán
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[var(--ink-primary)]">
                  Đăng ký trở thành Artist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Chính sách & An toàn
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
              <li>Kiểm duyệt bản quyền trước khi xuất bản</li>
              <li>Tải xuống lâu dài theo phiên bản Snapshot</li>
              <li>Thanh toán bảo mật qua Stripe & PayPal</li>
              <li>Hoàn tiền minh bạch trong 14 ngày</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <p>© 2026 NanaSprite Marketplace. Modular Monolith OOAD Project.</p>
          <p>
            Demo media via Kenney.nl (CC0), OpenGameArt.org, Khronos glTF Sample Assets &amp; attributed indie creators.
          </p>
        </div>
      </div>
    </footer>
  );
}

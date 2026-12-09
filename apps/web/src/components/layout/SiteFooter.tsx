import Link from "next/link";
import { BrandLogo } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#3a3359] bg-[#242039] text-[#FFF0CB]">
      <div className="ns-wrap py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" aria-label="NanaSprite Home" className="inline-flex">
              <BrandLogo showTagline inverted />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#D7CAB1]">
              Curated game asset storefront and milestone-escrow artist
              commissions built for Unity, Unreal Engine, and Godot teams.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FFC86A]">Catalog</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D7CAB1]">
              <li>
                <Link
                  href="/assets?category=3d-models"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  3D Models &amp; Characters
                </Link>
              </li>
              <li>
                <Link
                  href="/assets?category=2d-sprites"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  2D &amp; Pixel Sprites
                </Link>
              </li>
              <li>
                <Link
                  href="/assets?category=vfx-shaders"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  VFX &amp; Shaders
                </Link>
              </li>
              <li>
                <Link
                  href="/assets?category=audio-sfx"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  Audio &amp; SFX
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FFC86A]">Marketplace</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D7CAB1]">
              <li>
                <Link
                  href="/commissions"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  Hire an Artist
                </Link>
              </li>
              <li>
                <Link
                  href="/assets?onSale=1"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  Deals &amp; Vouchers
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  Cart &amp; Checkout
                </Link>
              </li>
              <li>
                <Link
                  href="/account?tab=apply-artist"
                  className="transition-colors hover:text-[#FFF0CB]"
                >
                  Become a Verified Artist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FFC86A]">
              Trust &amp; Licensing
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#D7CAB1]">
              <li>Human review before publication</li>
              <li>Permanent versioned snapshot downloads</li>
              <li>Protected Stripe &amp; PayPal payments</li>
              <li>14-day dispute &amp; refund coverage</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#3a3359] pt-6 text-xs text-[#A198B8] sm:flex-row sm:items-center">
          <p>© 2026 NanaSprite Marketplace. Modular Monolith Architecture.</p>
          <p>
            Demo media via Kenney.nl (CC0), OpenGameArt.org, Khronos glTF Sample
            Assets &amp; attributed indie creators.
          </p>
        </div>
      </div>
    </footer>
  );
}

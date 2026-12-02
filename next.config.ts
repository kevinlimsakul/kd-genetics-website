import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // The member card image route reads fonts + photo + logo from disk at
  // runtime; make sure they ship with that function on Vercel.
  outputFileTracingIncludes: {
    "/member/card/[token]/image": ["./assets/fonts/*", "./assets/card-bg.jpg", "./public/kd-logo.png"],
    "/hello/pass": ["./assets/fonts/*", "./assets/gift-bg.jpg", "./public/kd-logo.png"],
  },
  // kdgenetics.org/tour is the URL printed on signs/posters and encoded in the
  // QR codes. It drops the guest straight onto prices + booking form, tagged
  // src=qr so poster bookings show up as "via QR code" in Airtable. Keep this
  // path stable forever: printed QR codes can't be updated.
  async redirects() {
    return [
      { source: "/tour", destination: "/farm-tour?src=qr#book", permanent: false },
      // Old homepage draft (still mentions BioBizz); keep the file, hide the route.
      { source: "/preview-v1", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;

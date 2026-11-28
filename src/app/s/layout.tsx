import type { Metadata } from "next";

const hostname = process.env.HOSTNAME || "https://webtoolseasy.com";

export const metadata: Metadata = {
  title: "Decrypt Zero-Knowledge Encrypted File",
  description:
    "Decrypt end-to-end AES-256-GCM encrypted videos, audio, and files directly in your browser. Keys reside strictly in URL fragments and never touch any server.",
  alternates: {
    canonical: `${hostname}/s`,
  },
  robots: "noindex, nofollow",
};

export default function EncryptedShareLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}

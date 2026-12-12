import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import { LanguageProvider } from "@/hooks/useLanguage";
import { LocationProvider } from "@/hooks/useLocation";
import { ToastProvider } from "@/hooks/useToast";
import { AppShell } from "@/components/AppShell";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rent tree — Rent it · Earn from it",
    template: "%s | Rent tree",
  },
  description:
    "Rent items, book local skills, and discover verified properties & spaces near you on Rent tree.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#8B1E3F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen bg-[#FFF8FA] text-[#2B2B2B] antialiased">
        <ToastProvider>
          <LanguageProvider>
            <LocationProvider>
              <AuthProvider>
                <CartProvider>
                  <AppShell>{children}</AppShell>
                </CartProvider>
              </AuthProvider>
            </LocationProvider>
          </LanguageProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

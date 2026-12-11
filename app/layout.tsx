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
    default: "EarnIt — Turn What You Have Into What You Earn",
    template: "%s | EarnIt",
  },
  description:
    "Rent any item or book any local skill near you in Koratla. Protected by Trust Shield.",
};

export const viewport: Viewport = {
  themeColor: "#0F9D58",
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
      <body className="min-h-screen bg-[#FAFAF7] text-[#1F2937] antialiased">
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

import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { plus_jakarta_sans } from "@/utils/fonts";
import "./globals.css";
import { StoreProvider } from "@/store/provider";
import { ToastProvider } from "@/components/toast-provider";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AttendFlow",
  description: "Sign in to your AttendFlow school account.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plus_jakarta_sans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <StoreProvider>{children}</StoreProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KidAI — Chat with Spark",
  description: "Learn about technology and AI with Spark, your friendly AI guide!",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={nunito.variable}>
      <body className="bg-violet-50 font-sans antialiased">{children}</body>
    </html>
  );
}

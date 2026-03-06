import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relay Protocol Analytics",
  description: "Live cross-chain intent analytics powered by Envio HyperIndex",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-relay-bg text-relay-text antialiased">
        {children}
      </body>
    </html>
  );
}

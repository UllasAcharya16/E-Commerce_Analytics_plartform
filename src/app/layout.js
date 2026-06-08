import "./globals.css";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";

export const metadata = {
  title: "CommerceFlow - Enterprise E-Commerce Data Platform",
  description: "Enterprise e-commerce governance simulation platform utilizing real GCP BigQuery, Cloud Storage, and SQLite metadata.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full bg-zinc-950">
      <body className="h-full flex text-zinc-100 antialiased overflow-hidden">
        {/* Left Navigation Sidebar */}
        <Sidebar />

        {/* Right Content Pane */}
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
          {/* Top Header */}
          <Header />

          {/* Page Contents */}
          <main className="flex-1 overflow-y-auto bg-zinc-950 bg-grid-pattern p-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

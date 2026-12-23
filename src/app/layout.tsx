import "./globals.css";
export const metadata = { title: "BiznesFlow" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="uz" translate="no"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap" /></head><body>{children}</body></html>;
}

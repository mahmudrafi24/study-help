import "./globals.css";

export const metadata = {
  title: "StudyHelp • Exam practice",
  referrer: "no-referrer",
  icons: { icon: "/assets/dashboard.svg" },
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}

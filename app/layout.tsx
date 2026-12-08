import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"RequestFlow | Internal Operations",description:"Demo internal request management, approvals, SQL reporting and workflow integration"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

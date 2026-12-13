import React from "react";
import OsaiAdminFrame from "@/components/osai/OsaiAdminFrame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OsaiAdminFrame>{children}</OsaiAdminFrame>;
}

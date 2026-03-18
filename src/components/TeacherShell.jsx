import { useMemo } from "react";
import { useMediaQuery } from "../lib/useMediaQuery";
import MobileLayout from "./MobileLayout";
import DesktopLayout from "./DesktopLayout";
import { getStoredUser } from "../lib/auth";

export default function TeacherShell({ title, subtitle, onSearch, searchPlaceholder, children }) {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const user = useMemo(() => getStoredUser(), []);

  if (isMobile) {
    return (
      <MobileLayout user={user} title={title} subtitle={subtitle} onSearch={onSearch}>
        {children}
      </MobileLayout>
    );
  }

  return (
    <DesktopLayout user={user} role="professor" searchPlaceholder={searchPlaceholder || "Pesquisar…"}>
      {children}
    </DesktopLayout>
  );
}


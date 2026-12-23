import { AuthProvider } from "@/components/AuthProvider";
import { FeedbackProvider } from "@/components/ui/feedback";
import AppShell from "@/components/AppShell";

export default function AppLayout({ children }) {
  return (
    <AuthProvider>
      <FeedbackProvider>
        <AppShell>{children}</AppShell>
      </FeedbackProvider>
    </AuthProvider>
  );
}

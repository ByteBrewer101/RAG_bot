import { AuthSplitLayout } from "@/components/auth/auth-split-layout";

export const instant = false;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthSplitLayout>{children}</AuthSplitLayout>;
}

import { CreditCard } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BlurFadeSection } from "@/components/motion/blur-fade-section";

export default function BillingPage() {
  return (
    <BlurFadeSection index={0}>
      <EmptyState
        icon={CreditCard}
        title="Billing management coming soon"
        description="This page will include plan details, payment methods, invoices, and subscription controls."
      />
    </BlurFadeSection>
  );
}

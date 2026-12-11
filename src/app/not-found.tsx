import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/layout/site-header";

export default function NotFound() {
  return (
    <Container className="text-center">
      <p className="font-mono text-[12px] text-fg-subtle">404</p>
      <h1 className="mt-1 text-lg font-semibold">Not found</h1>
      <p className="mt-1 text-[13px] text-fg-muted">This bounty or profile doesn’t exist or isn’t public.</p>
      <ButtonLink href="/bounties" className="mt-4">Back to marketplace</ButtonLink>
    </Container>
  );
}

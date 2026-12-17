import Shell from "@/components/Shell";
import "./operations.css";
export default function OperationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Shell>{children}</Shell>;
}

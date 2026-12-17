import Operational from "@/components/Operational";
import { views } from "@/mocks";
export default function Page() {
  return <Operational section="finance" data={views.finance} />;
}

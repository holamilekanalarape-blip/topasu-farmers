import { AssistantChat } from "@/components/assistant-chat";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Ask Topasu" };

export default function AssistantPage() {
  return (
    <>
      <PageHeader
        title="Ask Topasu"
        subtitle="Farming help for US crops, seeds, the marketplace, and loan applications."
      />
      <div className="card">
        <AssistantChat />
      </div>
    </>
  );
}

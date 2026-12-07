import { getDictionary } from "../../dictionaries";
import { Notice } from "../../ui";

export default async function InvestmentsPage() {
  const { investmentsPage: text } = await getDictionary();

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">{text.title}</h1>
      <Notice title={text.emptyTitle} body={text.emptyBody} />
    </div>
  );
}

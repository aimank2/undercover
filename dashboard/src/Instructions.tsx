import { Card } from "@/components/ui/card";
import { useInstructions } from "./api";
import { Alert, PageTitle } from "./Parts";

/** Renders the headings, lists and paragraphs the instructions use. */
function Block({ text }: Readonly<{ text: string }>) {
  if (text.startsWith("## "))
    return <h2 className="mt-5 mb-2">{text.slice(3)}</h2>;
  if (text.startsWith("# ")) return null;
  const items = text
    .split("\n")
    .map((line) => <li key={line}>{line.replace(/^(-|\d+\.) /, "")}</li>);
  if (text.startsWith("- "))
    return <ul className="my-2 list-disc pl-6">{items}</ul>;
  if (text.startsWith("1. "))
    return <ol className="my-2 list-decimal pl-6">{items}</ol>;
  return <p className="my-2">{text}</p>;
}

export function Instructions() {
  const { data, error } = useInstructions();

  return (
    <>
      <PageTitle
        title="Agent instructions"
        tagline="What the UnderCover Agent is told. Read only."
      />
      {error && <Alert>{error}</Alert>}
      <Card className="max-w-3xl">
        {data?.text
          .trim()
          .split("\n\n")
          .map((block) => (
            <Block key={block} text={block} />
          ))}
      </Card>
    </>
  );
}

import { useInstructions } from "./api";

/** Renders the headings, lists and paragraphs the instructions use. */
function Block({ text }: Readonly<{ text: string }>) {
  if (text.startsWith("## ")) return <h2>{text.slice(3)}</h2>;
  if (text.startsWith("# ")) return null;
  const lines = text.split("\n");
  const items = lines.map((line) => (
    <li key={line}>{line.replace(/^(-|\d+\.) /, "")}</li>
  ));
  if (text.startsWith("- ")) return <ul>{items}</ul>;
  if (text.startsWith("1. ")) return <ol>{items}</ol>;
  return <p>{text}</p>;
}

export function Instructions() {
  const { data, error } = useInstructions();

  return (
    <>
      <h1>Agent instructions</h1>
      <p className="tagline">What the UnderCover Agent is told. Read only.</p>
      {error && <p role="alert">{error}</p>}
      <div className="panel reading">
        {data?.text
          .trim()
          .split("\n\n")
          .map((block) => (
            <Block key={block} text={block} />
          ))}
      </div>
    </>
  );
}

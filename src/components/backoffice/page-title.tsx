/** Two-tone title: what the page is, then a quieter second line. */
export function PageTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <h1 className="bo-title">
      {title} <span>{detail}</span>
    </h1>
  );
}

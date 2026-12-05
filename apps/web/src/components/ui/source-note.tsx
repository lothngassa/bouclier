import { SOURCES, type SourceId } from "@/content/sources";

/** Référence de source en exposant, comme dans un rapport : courte, cliquable, vérifiable. */
export function SourceNote({ id }: { id: SourceId }) {
  const source = SOURCES[id];
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${source.publisher}, ${source.title} (${source.date})`}
      className="font-mono text-[10.5px] text-ink-3 underline decoration-rule underline-offset-2 hover:text-accent"
    >
      {source.publisher}
    </a>
  );
}

import GlyphText from '../glyph/GlyphText';

/** A section's title in big glyph type */
export default function SectionHeader({ title, size = 'min(15vw, 10rem)' }: { title: string; size?: string }) {
  return (
    <div className="mb-14 sm:mb-20">
      <GlyphText as="h2" text={title} size={size} interactive hoverColor="var(--color-lime)" className="text-paper" />
    </div>
  );
}

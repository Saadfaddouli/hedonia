import type { OpeningEssay as Essay } from '../../i18n/copy';

type Props = {
  essay: Essay;
};

export default function OpeningEssay({ essay }: Props) {
  const titleFace = essay.titleFace || 'sans';
  return (
    <article className={`open-essay open-essay--${essay.id}`}>
      {essay.logo ? (
        <p className="open-essay__logo">
          <img
            src={essay.logo.src}
            alt={essay.brand || ''}
            width={essay.logo.width}
            height={essay.logo.height}
          />
        </p>
      ) : (
        <>
          {essay.kicker && essay.brandFace !== 'block' ? (
            <p className="open-essay__kicker">{essay.kicker}</p>
          ) : null}
          {essay.brand ? (
            <p className={`open-essay__brand open-essay__brand--${essay.brandFace || 'plain'}`}>
              {essay.brandFace === 'block' ? (
                <>
                  <span className="open-essay__brand-mark">{essay.brand}</span>
                  {essay.kicker ? <span className="open-essay__brand-tag">{essay.kicker}</span> : null}
                </>
              ) : (
                essay.brand
              )}
            </p>
          ) : null}
        </>
      )}
      {essay.id === 'dream' ? null : (
        <h2 className={`open-essay__title open-essay__title--${titleFace}`}>{essay.title}</h2>
      )}
      {essay.id === 'dream' ? <h2 className="sr-only">{essay.title}</h2> : null}
      {essay.paragraphs.map((p) => (
        <p key={p.slice(0, 48)} className="open-essay__body">
          {p}
        </p>
      ))}
    </article>
  );
}

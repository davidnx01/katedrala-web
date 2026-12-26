import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { HeroSlideshow, type HeroSlide } from "@/components/sections/HeroSlideshow";
import { HeroVideo } from "@/components/sections/HeroVideo";
import { Container } from "@/components/layout/Container";
import { Link } from "@/i18n/navigation";
import { getStrapiMediaUrl } from "@/lib/strapi-media";
import type { StrapiHeroSection } from "@/types/strapi";

interface HeroProps {
  hero?: StrapiHeroSection;
}

const FALLBACK_SLIDES = ["/images/dom-martina.jpg", "/images/hero-main-2.webp"];

/**
 * photo → video → photo → video …, then the remaining videos once photos run out.
 * Always starts with a photo, which is the LCP element and must not wait on video.
 */
function interleave(photos: HeroSlide[], videos: HeroSlide[]): HeroSlide[] {
  const result: HeroSlide[] = [];
  const length = Math.max(photos.length, videos.length);
  for (let index = 0; index < length; index += 1) {
    if (index < photos.length) result.push(photos[index]);
    if (index < videos.length) result.push(videos[index]);
  }
  return result;
}

export function Hero({ hero }: HeroProps) {
  const t = useTranslations("Hero");

  const titleLine1 = hero?.titleLine1 || t("titleLine1");
  const titleLine2 = hero?.titleLine2 || t("titleLine2");
  const titleEmphasis = hero?.titleEmphasis || t("titleEmphasis");
  // One fact per line in the CMS `subtitle`; a trailing "(…)" becomes the gold caption.
  const facts = (hero?.subtitle || t("subtitle"))
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
      return match ? { text: match[1], caption: match[2] } : { text: line, caption: undefined };
    });
  const ctas = [hero?.ctaPrimary, hero?.ctaSecondary].filter(
    (cta): cta is NonNullable<typeof cta> => Boolean(cta?.label && cta.href),
  );

  const cmsPhotos = (hero?.images ?? []).flatMap((image): HeroSlide[] => {
    const src = getStrapiMediaUrl(image);
    // `images` only accepts photos, but guard anyway: a video here would break <Image>.
    if (!src || image.mime?.startsWith("video/")) return [];
    return [{ kind: "image", src, alt: image.alternativeText || t("imageAlt") }];
  });
  const photos: HeroSlide[] =
    cmsPhotos.length > 0
      ? cmsPhotos
      : FALLBACK_SLIDES.map((src) => ({ kind: "image", src, alt: t("imageAlt") }));
  const videos = (hero?.videos ?? []).flatMap((video): HeroSlide[] => {
    const src = getStrapiMediaUrl(video);
    return src && (!video.mime || video.mime.startsWith("video/")) ? [{ kind: "video", src }] : [];
  });
  // With a video in the CMS, the hero shows ONLY video — no photos. Photos are the
  // fallback (and the slideshow) when the `videos` field is empty.
  const videoSources = videos.map((slide) => slide.src);
  const media =
    videoSources.length > 0 ? (
      <HeroVideo sources={videoSources} />
    ) : (
      <HeroSlideshow slides={interleave(photos, videos)} />
    );

  return (
    <section className="relative mt-11 flex min-h-[clamp(440px,72svh,600px)] overflow-hidden bg-navy md:mt-12 lg:mt-[50px] lg:min-h-[clamp(620px,80svh,780px)]">
      {media}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-navy/90 via-navy/30 to-transparent"
      />
      <Container className="relative flex w-full flex-col justify-end pt-24 pb-6 md:pb-8 lg:pb-10">
        <h1 className="sr-only">
          {titleLine1} {titleLine2} {titleEmphasis}
        </h1>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <ul className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-3 md:gap-6 lg:gap-8">
            {facts.map((fact) => (
              <li key={fact.text} className="flex flex-col gap-1 border-l-2 border-gold pl-3 lg:pl-4">
                {fact.caption && (
                  <span className="text-xs font-semibold tracking-widest text-gold uppercase">
                    {fact.caption}
                  </span>
                )}
                <span className="font-serif text-base leading-snug text-white text-balance md:text-lg lg:text-xl">
                  {fact.text}
                </span>
              </li>
            ))}
          </ul>
          {ctas.length > 0 && (
            <div className="flex flex-col gap-3 sm:flex-row">
              {ctas.map((cta, index) => (
                <Button
                  key={cta.href + cta.label}
                  render={<Link href={cta.href} />}
                  nativeButton={false}
                  variant={index === 0 ? undefined : "outline"}
                  className={
                    index === 0
                      ? "w-full whitespace-nowrap sm:w-fit"
                      : "w-full whitespace-nowrap border-white/30 bg-transparent text-white hover:bg-white/10 sm:w-fit"
                  }
                >
                  {cta.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

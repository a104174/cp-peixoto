import Image from "next/image";

/** Gold monogram. Decorative: the company name is always written next to it. */
export function BrandMark() {
  return (
    <Image
      alt=""
      className="bo-brand-mark"
      height={266}
      loading="eager"
      sizes="40px"
      src="/brand/cp-peixoto-monogram-gold.png"
      width={206}
    />
  );
}

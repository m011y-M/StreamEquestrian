export type HeroSlide = {
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  photographer: string;
  country: "United States" | "Argentina" | "International";
  source: string;
  license: string;
  licenseUrl: string;
};

export type PhotoFeedStatus = "popular" | "recent" | "fallback" | "empty";

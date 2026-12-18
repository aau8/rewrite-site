interface ReviewImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  thumbnail?: string;
}

export const reviewImages: ReviewImage[] = [1, 2, 3, 4].map((number) => ({
  src: `images/reviews/demo-${number}.svg`,
  width: 720,
  height: 1320,
  alt: `Демонстрационный макет скриншота ${number}`,
}));

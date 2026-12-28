import localFont from "next/font/local";

export const plus_jakarta_sans = localFont({
  src: [
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-ExtraBold.ttf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const plus_jakarta_light = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Light.ttf",
});

export const plus_jakarta_regular = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Regular.ttf",
});

export const plus_jakarta_medium = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Medium.ttf",
});

export const plus_jakarta_bold = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Bold.ttf",
});

export const plus_jakarta_semi_bold = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-SemiBold.ttf",
});

export const plus_jakarta_extra_bold = localFont({
  src: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-ExtraBold.ttf",
});

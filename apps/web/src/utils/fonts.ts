import localFont from "next/font/local";

export const plus_jakarta_sans = localFont({
  src: [
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Light.ttf",
      weight: "300",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Regular.ttf",
      weight: "400",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Medium.ttf",
      weight: "500",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-SemiBold.ttf",
      weight: "600",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-Bold.ttf",
      weight: "700",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans/PlusJakartaSans-ExtraBold.ttf",
      weight: "800",
    },
  ],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});


// 
// export const bubble_regular = localFont({
//   src: "../../public/fonts/bubble/BubblerOne-Regular.ttf",
// });

// export const nohemi_regular = localFont({
//   src: "../../public/fonts/nohemi/Nohemi-Regular.woff",
// });

// export const nohemi_medium = localFont({
//   src: "../../public/fonts/nohemi/Nohemi-Medium.woff",
// });

// export const nohemi_semibold = localFont({
//   src: "../../public/fonts/nohemi/Nohemi-SemiBold.woff",
// });
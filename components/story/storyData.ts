export type StoryBeat = {
  id: "kitchen" | "journey" | "vendor" | "customer";
  number: string;
  kicker: string;
  title: string;
  body: string;
  image: { src: string; alt: string };
};

export const STORY_BEATS: StoryBeat[] = [
  {
    id: "kitchen",
    number: "01",
    kicker: "Home kitchen",
    title: "Fresh idlis, made at home.",
    body: "Every story starts in a real home kitchen, with batter prepared fresh and idlis steamed soft and warm.",
    image: {
      src: "/images/menu/2-idly.webp",
      alt: "Soft South Indian idlis freshly made in a home kitchen",
    },
  },
  {
    id: "journey",
    number: "02",
    kicker: "On the way",
    title: "Packed with care.",
    body: "Food is sealed in steel tiffins and carried to our street cart, kept covered and well looked after on the way.",
    image: {
      src: "/images/menu/veg-meals.webp",
      alt: "Traditional vegetarian meal packed for travel",
    },
  },
  {
    id: "vendor",
    number: "03",
    kicker: "The street cart",
    title: "Served hot from our cart.",
    body: "Our Madurai street cart brings CookOnStay food straight to the street, ready to enjoy.",
    image: {
      src: "/images/cookonstay-stall.webp",
      alt: "CookOnStay street-food cart in Madurai",
    },
  },
  {
    id: "customer",
    number: "04",
    kicker: "Handed to you",
    title: "From our hands to yours.",
    body: "Every plate is handed over with a smile, because the people we serve are the reason we cook.",
    image: {
      src: "/images/menu/veg-biryani.webp",
      alt: "Vegetable biryani served to a customer",
    },
  },
];

export const STEP_LABELS = ["Kitchen", "Travel", "Cart", "Hand-off", "Promise"];

export const FINAL_MESSAGE = {
  kicker: "Our promise",
  title: "From Our Home to Your Heart.",
  body: "Every plate starts in a home kitchen and ends with someone we are proud to serve. That is the CookOnStay promise.",
};

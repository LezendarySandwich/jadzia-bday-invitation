export type Venue = "cinnamon" | "cote";
export type Diet = "vegetarian" | "nonvegetarian";

export type Meal = {
  label: string;
  starter: string;
  main: string;
  lastCourse: string;
  foodPence: number;
  guests?: number;
  note?: string;
};

type Restaurant = {
  id: Venue;
  name: string;
  cuisine: string;
  address: string;
  photo: string;
  photoAlt: string;
  branchUrl: string;
  menuUrl: string;
  sweet: string;
  meals: Record<Diet, Meal[]>;
};

export const restaurants: Restaurant[] = [
  {
    id: "cinnamon",
    name: "Cinnamon Kitchen City",
    cuisine: "Modern Indian",
    address: "9 Devonshire Square, London EC2M 4YL",
    photo: "/restaurants/cinnamon-kitchen-city.webp",
    photoAlt: "Set tables and turquoise-cushioned chairs beneath brass lanterns in Cinnamon Kitchen City’s dining room.",
    branchUrl: "https://www.cinnamon-kitchen.com/london-city/",
    menuUrl: "https://bunny-wp-pullzone-yivw8kagoj.b-cdn.net/wp-content/uploads/2026/10/CF-CK-City-ALC-20.08.26.pdf",
    sweet: "Rasmalai tres leches cake with pistachio nougatine. The menu marks the date pancake as vegan and leaves the cake’s vegetarian status open.",
    meals: {
      vegetarian: [
        { label: "The kofta dinner", starter: "Pressed watermelon chaat", main: "Kale and quinoa kofta with lemon rice", lastCourse: "Vegan date pancake", foodPence: 3350 },
        { label: "The chilli paneer dinner", starter: "Chinjabi chilli paneer", main: "Bharwan karela", lastCourse: "Vegan date pancake", foodPence: 3900 },
      ],
      nonvegetarian: [
        { label: "The biryani dinner", starter: "Pressed watermelon chaat", main: "Kashmiri chicken biryani", lastCourse: "Rasmalai tres leches cake", foodPence: 3550 },
        { label: "The salmon dinner", starter: "Pressed watermelon chaat", main: "Gongura salmon", lastCourse: "Rasmalai tres leches cake", foodPence: 4100 },
        { label: "The pork belly dinner", starter: "Keralan spiced squid", main: "Kodagu pork belly", lastCourse: "Rasmalai tres leches cake", foodPence: 4350 },
        { label: "The lamb and venison dinner", starter: "Chargrilled lamb fillet", main: "Venison pathar kebab", lastCourse: "Coffee cream profiterole", foodPence: 5600 },
        { label: "Highest individual meal", starter: "Venison pathar kebab, starter portion", main: "Venison pathar kebab, main portion", lastCourse: "Coffee cream profiterole", foodPence: 5900, note: "The restaurant offers the venison in two sizes, so this total features it twice." },
      ],
    },
  },
  {
    id: "cote",
    name: "Côte St Katharine Docks",
    cuisine: "French brasserie by the marina",
    address: "1 St Katharine’s Way, London E1W 1UN",
    photo: "/restaurants/cote-st-katharine-docks.webp",
    photoAlt: "Brass table lamps and mustard banquettes beneath framed artwork inside Côte St Katharine Docks.",
    branchUrl: "https://www.cote.co.uk/restaurant/st-katharine-docks",
    menuUrl: "https://www.cote.co.uk/restaurant/st-katharine-docks/menus?menucode=main-menu",
    sweet: "Warm chocolate fondant with salted caramel sauce and vanilla ice cream. The fondant and lemon tart are both marked vegetarian.",
    meals: {
      vegetarian: [
        { label: "The fondant dinner", starter: "Twice-baked soufflé", main: "Provençal vegetable tarte Tatin", lastCourse: "Warm chocolate fondant", foodPence: 3795 },
        { label: "The pasta dinner", starter: "Baked beetroot and lentil salad", main: "Creamy tomato mafalde", lastCourse: "Warm madeleines", foodPence: 3185 },
        { label: "The risotto dinner", starter: "Twice-baked soufflé", main: "Green risotto", lastCourse: "Christmas pudding ice cream with brandy", foodPence: 3885 },
      ],
      nonvegetarian: [
        { label: "The bourguignon dinner", starter: "Roast chicken Dijonnaise", main: "Beef bourguignon", lastCourse: "Lemon tart", foodPence: 4295 },
        { label: "The hake dinner", starter: "Panko prawn cocktail", main: "Golden curried hake", lastCourse: "Lemon tart", foodPence: 4440 },
        { label: "Highest with a sweet ending", starter: "Sautéed scallops", main: "Fillet steak", lastCourse: "Christmas pudding ice cream with brandy", foodPence: 6085 },
        { label: "Highest individual meal", starter: "Sautéed scallops", main: "Fillet steak", lastCourse: "Cheese plate", foodPence: 6285 },
        { label: "A steak dinner for two", starter: "Two portions of sautéed scallops", main: "Côte de bœuf to share", lastCourse: "Two cheese plates", foodPence: 13175, guests: 2, note: "£131.75 for two before service. The displayed estimate is each person’s share." },
      ],
    },
  },
];

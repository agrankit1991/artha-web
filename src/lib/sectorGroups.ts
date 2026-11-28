/**
 * Broad headings over the provider's sectors, for a list of all of them.
 *
 * The provider's sector tags (153 on 2026-11-28) carry no hierarchy, and a
 * flat list of that many is hard to read, so the owner asked for sections
 * (2026-11-28). The grouping is judgement, written by hand here; the tags
 * are spelled exactly as the platform serves them, near-duplicates and all
 * ("Auto Ancillaries" beside "Auto Ancillary"). A tag not listed, such as
 * one the provider adds later, falls under `OTHER_SECTORS` rather than out
 * of the list.
 */

/** One heading and the sector tags under it. */
export interface SectorGroup {
  name: string;
  sectors: readonly string[];
}

/** The heading for a tag no group names, and for the provider's catch-alls. */
export const OTHER_SECTORS = "Other";

/** The headings in the order they are read, each with its tags by name. */
export const SECTOR_GROUPS: readonly SectorGroup[] = [
  {
    name: "Financials",
    sectors: [
      "Asset Management",
      "Bank",
      "Finance",
      "Financial Services",
      "Housing Finance",
      "Insurance",
      "Investment",
      "NBFC",
      "Ratings",
      "Stock Broking",
      "Stock/ Commodity Brokers",
    ],
  },
  {
    name: "Technology and telecom",
    sectors: [
      "BPO/ITeS",
      "Electronics",
      "IT - Education",
      "IT - Hardware",
      "IT - Networking",
      "IT - Software",
      "Telecom Equipment & Infra Services",
      "Telecom-Service",
      "Telecommunication",
    ],
  },
  {
    name: "Healthcare",
    sectors: ["Healthcare", "Healthcare Services", "Medical Equipment", "Pharmaceuticals"],
  },
  {
    name: "Automobiles and parts",
    sectors: [
      "Auto Ancillaries",
      "Auto Ancillary",
      "Automobile",
      "Batteries",
      "Bearings",
      "Cycles",
      "Tyres",
      "Tyres & Allied",
    ],
  },
  {
    name: "Engineering and capital goods",
    sectors: [
      "Abrasives",
      "Aerospace & Defence",
      "Cable",
      "Capital Goods",
      "Capital Goods - Electrical Equipment",
      "Capital Goods-Non Electrical Equipment",
      "Castings",
      "Castings, Forgings & Fasteners",
      "Compressors",
      "Defence",
      "Diesel Engines",
      "Electric Equipment",
      "Engineering",
      "Fasteners",
      "Forgings",
      "Railways Wagons",
      "Ship Building",
      "Transmission Towers",
      "Welding Equipment",
    ],
  },
  {
    name: "Metals and mining",
    sectors: [
      "Aluminium Products",
      "Ferro Alloys",
      "Metal",
      "Minerals",
      "Mining & Mineral products",
      "Non Ferrous Metals",
      "Refractories",
      "Steel",
      "Steel & Iron Products",
    ],
  },
  {
    name: "Energy and power",
    sectors: [
      "Crude Oil & Natural Gas",
      "Gas Distribution",
      "Gas Transmission",
      "Gases & Fuels",
      "Lubricants",
      "Oil Drill/Allied",
      "Oil Exploration",
      "Power",
      "Power Generation & Distribution",
      "Power Infrastructure",
      "Refineries",
    ],
  },
  {
    name: "Chemicals and materials",
    sectors: [
      "Agrochemicals",
      "Carbon Black",
      "Chemicals",
      "Dyes & Pigments",
      "Fertilizers",
      "Glass",
      "Glass & Glass Products",
      "Packaging",
      "Paints",
      "Paints/Varnish",
      "Paper",
      "Petrochemicals",
      "Plastic Products",
      "Rubber Products",
    ],
  },
  {
    name: "Construction and real estate",
    sectors: [
      "Cement",
      "Ceramic Products",
      "Ceramics",
      "Co-Working",
      "Construction",
      "Construction Materials",
      "Infrastructure",
      "Infrastructure Developers & Operators",
      "Plywood Boards/Laminates",
      "Realty",
      "wood Products",
    ],
  },
  {
    name: "Consumer goods",
    sectors: [
      "Air Conditioners",
      "Consumer Durables",
      "Decoratives",
      "Detergents & Soaps",
      "Diamond, Gems and Jewellery",
      "Dry cells",
      "FMCG",
      "Household Products",
      "Jewellery",
      "Photographic Products",
      "Stationery",
      "Watches & Accessories",
    ],
  },
  {
    name: "Textiles and footwear",
    sectors: ["Footwear", "Leather", "Readymade Garments/Apparels", "Textile"],
  },
  {
    name: "Food, drink and farming",
    sectors: [
      "Agriculture",
      "Alcoholic Beverages",
      "Aquaculture",
      "Breweries",
      "Consumer Food",
      "Edible Oil",
      "Floriculture",
      "Plantation & Plantation Products",
      "Solvent Extraction",
      "Sugar",
      "Tea/Coffee",
      "Tobacco",
      "Tobacco Products",
    ],
  },
  {
    name: "Retail and services",
    sectors: [
      "E-Commerce/App based Aggregator",
      "Education",
      "Educational Institutions",
      "Hotel",
      "Hotels & Restaurants",
      "Quick Service Restaurant",
      "Recreation",
      "Retailing",
      "Trading",
      "Travel Services",
      "e-Commerce",
    ],
  },
  {
    name: "Media",
    sectors: [
      "Entertainment",
      "Film Production",
      "Media - Print/Television/Radio",
      "Printing & Stationery",
      "Printing And Publishing",
      "TV Broadcasting",
    ],
  },
  {
    name: "Transport and logistics",
    sectors: [
      "Air Transport Service",
      "Airlines",
      "Courier Services",
      "Logistics",
      "Port",
      "Shipping",
    ],
  },
];

/** Every heading in order, `OTHER_SECTORS` last. */
export const SECTOR_GROUP_NAMES: readonly string[] = [
  ...SECTOR_GROUPS.map((one) => one.name),
  OTHER_SECTORS,
];

/** Each tag's place in `SECTOR_GROUP_NAMES`, looked up once. */
const PLACE = new Map<string, number>(
  SECTOR_GROUPS.flatMap((group, at) => group.sectors.map((sector) => [sector, at] as const)),
);

/**
 * Which heading a sector sits under.
 *
 * @param sector - The sector's tag, as the platform serves it.
 * @returns Its heading's place in `SECTOR_GROUP_NAMES`; the last place,
 *   `OTHER_SECTORS`, for a tag no group names.
 */
export function sectorGroupOf(sector: string): number {
  return PLACE.get(sector) ?? SECTOR_GROUPS.length;
}

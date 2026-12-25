import { defineConfig, type Collection, type TinaField } from "tinacms";

// The Paradise page shown on plantify.org. One group per section, in page order.

const altRule = (v?: string) => (v && v.trim().length < 8 ? "Write at least 8 characters." : undefined);

const text = (name: string, label: string, description?: string): TinaField => ({ type: "string", name, label, description });
const long = (name: string, label: string, description?: string): TinaField => ({ type: "string", name, label, description, ui: { component: "textarea" } });
const photo = (label = "Photo", alt = true): TinaField[] => [
  { type: "image", name: "photo", label },
  ...(alt ? [{ type: "string", name: "photoAlt", label: `${label}: description for screen readers`, ui: { validate: altRule } } as TinaField] : []),
];
const link = (label: string): TinaField[] => [text("linkLabel", `${label}: words`), text("link", `${label}: link`)];
const focus = text("photoFocus", "Photo focus point", "Optional, e.g. 50% 35%. Keeps faces in the crop.");
const photos = (name: string, label: string, description: string, withFocus = true): TinaField => ({
  type: "object",
  name,
  label,
  description,
  list: true,
  ui: { itemProps: (i: { photoAlt?: string }) => ({ label: i?.photoAlt || "Photo" }) },
  fields: [...photo(), ...(withFocus ? [focus] : [])],
});
const PARAGRAPHS = "Leave an empty line between paragraphs.";
const group = (name: string, label: string, fields: TinaField[]): TinaField => ({ type: "object", name, label, fields });
const list = (name: string, label: string, fields: TinaField[]): TinaField => ({
  type: "object",
  name,
  label,
  list: true,
  ui: { itemProps: (i: { title?: string }) => ({ label: i?.title }) },
  fields,
});

const page: Collection = {
  name: "page",
  label: "Paradise garden page",
  path: "content",
  format: "json",
  ui: { router: () => "/", allowedActions: { create: false, delete: false } },
  fields: [
    group("hero", "Top of page", [text("heading", "Heading"), text("line", "Line under heading"), photos("photos", "Photos", "They fade from one to the next.")]),
    group("happens", "What happens here", [
      text("heading", "Heading"),
      list("items", "Cards", [
        text("title", "Title"),
        text("meta", "Small label"),
        long("text", "Text", PARAGRAPHS),
        photos("photos", "Photos", "The first one shows first, the rest fade in after it."),
      ]),
    ]),
    group("program", "Grow With Us", [
      text("heading", "Heading"),
      text("label", "Small label"),
      ...photo("Banner photo", false),
      focus,
      long("text", "Text"),
      ...link("Link"),
      text("credit", "Funding credit"),
    ]),
    group("schedule", "Schedule", [
      text("hours", "Hours"),
      {
        type: "object",
        name: "days",
        label: "Days",
        description: "Grouped by month on the page, in date order. Past days are dimmed on their own.",
        list: true,
        ui: { itemProps: (i: { date?: string; title?: string }) => ({ label: [i?.date, i?.title].filter(Boolean).join("  ") }) },
        fields: [
          {
            type: "string",
            name: "date",
            label: "Date",
            description: "Year-month-day, e.g. 2027-02-07.",
            required: true,
            ui: { validate: (v?: string) => (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v ?? "") ? undefined : "Write the date like 2027-02-07.") },
          },
          text("title", "Title"),
          text("kind", "Type", "Workday, Workshop, Learning lab or Community Connect."),
          long("text", "Text"),
          long("more", "Text under See more", `${PARAGRAPHS} Write a link as [words](https://address).`),
          ...photo("Photo", false),
          photos("photos", "Photos under See more", "Optional.", false),
          text("color", "Background color", "Optional color code, e.g. #5E6656."),
        ],
      },
      text("note", "Note under the schedule"),
    ]),
    group("feed", "From the garden", [text("heading", "Heading"), text("text", "Text"), photos("photos", "Photos", "The description shows under the photo when it is opened.", false)]),
    group("visit", "Come on a Sunday", [
      text("heading", "Heading"),
      list("facts", "Facts", [text("title", "Label"), text("text", "Text")]),
      text("directions", "Get directions link", "Also used at the top of the page."),
      ...photo(),
      text("caption", "Photo caption"),
      text("mapSearch", "Map search", "What the map looks up. Include the street address."),
    ]),
    group("lot", "A garden on a car lot", [
      text("heading", "Heading"),
      long("text", "Text", PARAGRAPHS),
      text("note", "Small print"),
      ...photo("Still photo"),
      text("video", "Video file", "Ask Oliver to change video files."),
      text("videoSmall", "Video file for phones"),
    ]),
    group("touch", "Stay in touch", [text("heading", "Heading"), text("text", "Text"), text("button", "Button")]),
    long("description", "Page description for search and sharing"),
  ],
};

export default defineConfig({
  branch: "main",
  // The Client ID on the Tina Cloud project's Overview tab. It is public. .github/workflows/publish.yml passes it in.
  clientId: process.env.TINA_CLIENT_ID || null,
  // Tina asks for a token here, but the page is built from the files in this repository and never uses one.
  token: "not-used",
  build: { outputFolder: "admin", publicFolder: "./", basePath: "paradise" },
  media: {
    tina: { mediaRoot: "uploads", publicFolder: "./" },
    accept: ["webp", "jpg", "jpeg", "png", "avif"],
  },
  schema: { collections: [page] },
});

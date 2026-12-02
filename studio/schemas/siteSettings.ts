import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  __experimental_actions: ["update", "publish"],
  fields: [
    defineField({
      name: "headerLogoAnimated",
      title: "Header Animated Logo (GIF)",
      type: "image",
      description: "Animated logo displayed in the header across all pages.",
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative Text",
          type: "string",
          description: "Accessibility text (default: 'Janae Dueck Coraggio').",
        }),
      ],
    }),
    defineField({
      name: "headerLogo",
      title: "Header Logo (Static Fallback)",
      type: "image",
      description: "Fallback static logo displayed in the header if no animated logo is uploaded.",
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative Text",
          type: "string",
          description: "Accessibility text (default: 'Janae Dueck Coraggio').",
        }),
      ],
    }),
    defineField({
      name: "footerLogo",
      title: "Footer Logo",
      type: "image",
      description: "Artwork logo (GIF or static image) displayed in the footer of every page.",
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative Text",
          type: "string",
          description: "Accessibility text (default: 'Janae Dueck Coraggio').",
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return { title: "Site Settings" };
    },
  },
});

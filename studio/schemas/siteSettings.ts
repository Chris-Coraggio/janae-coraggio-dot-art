import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  __experimental_actions: ["update", "publish"],
  fieldsets: [
    {
      name: "navbar",
      title: "Navigation Bar",
      options: { collapsible: true, collapsed: false },
    },
    {
      name: "logos",
      title: "Logos",
      options: { collapsible: true, collapsed: false },
    },
  ],
  fields: [
    defineField({
      name: "navbarFontColor",
      title: "Navbar Font Color",
      type: "string",
      fieldset: "navbar",
      description: 'Hex or CSS color for navbar link text (e.g. "#7e5e3e", "#4a3728", "#000000"). Leave blank for theme default (#7e5e3e).',
      initialValue: "#7e5e3e",
    }),
    defineField({
      name: "navbarActiveColor",
      title: "Navbar Active & Hover Color",
      type: "string",
      fieldset: "navbar",
      description: 'Hex or CSS color for the active page link and hover state (e.g. "#b509ac", "#7e5e3e"). Leave blank for theme default (#b509ac).',
      initialValue: "#b509ac",
    }),
    defineField({
      name: "navbarFontSize",
      title: "Navbar Font Size",
      type: "string",
      fieldset: "navbar",
      description: 'Font size for navbar links (e.g. "16px", "18px", "1.1rem"). Bare numbers default to px. Leave blank for default (16px).',
      initialValue: "16px",
    }),
    defineField({
      name: "navbarItems",
      title: "Navbar Items (Labels & Ordering)",
      type: "array",
      fieldset: "navbar",
      description: "Drag items up or down to reorder the navigation bar. Click an item to edit its label or show/hide it.",
      of: [
        {
          type: "object",
          name: "navbarItem",
          title: "Navbar Item",
          fields: [
            defineField({
              name: "pageKey",
              title: "Page",
              type: "string",
              options: {
                list: [
                  { title: "Home (/)", value: "home" },
                  { title: "About (/about)", value: "about" },
                  { title: "Books (/books/)", value: "books" },
                  { title: "Workshops (/workshops/)", value: "workshops" },
                  { title: "Murals (/murals/)", value: "murals" },
                  { title: "Contact (/contact/)", value: "contact" },
                ],
              },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "label",
              title: "Navbar Label",
              type: "string",
              description: "Text shown in the navigation bar. Leave blank to fall back to the page's Sanity title.",
            }),
            defineField({
              name: "enabled",
              title: "Show in Navbar",
              type: "boolean",
              initialValue: true,
            }),
          ],
          preview: {
            select: {
              title: "label",
              pageKey: "pageKey",
              enabled: "enabled",
            },
            prepare({ title, pageKey, enabled }) {
              const hiddenTag = enabled === false ? " (Hidden)" : "";
              return {
                title: `${title || pageKey || "Untitled"}${hiddenTag}`,
                subtitle: `Page: ${pageKey || "unset"}`,
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: "headerLogoAnimated",
      title: "Header Animated Logo (GIF)",
      type: "image",
      fieldset: "logos",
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
      fieldset: "logos",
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
      fieldset: "logos",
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

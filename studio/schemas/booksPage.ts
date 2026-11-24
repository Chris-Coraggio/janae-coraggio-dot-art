import { defineField, defineType } from "sanity";

export const booksPage = defineType({
  name: "booksPage",
  title: "Books Page",
  type: "document",
  // Singleton — only one document of this type should ever exist
  __experimental_actions: ["update", "publish"],
  fields: [
    defineField({
      name: "title",
      title: "Page Title",
      type: "string",
      description: 'The title of the page displayed in navigation and browser tab (default: "Books").',
      initialValue: "Books",
    }),
    defineField({
      name: "navbar_enabled",
      title: "Show in Navigation Bar",
      type: "boolean",
      description: "Toggle on to show this page link in the top navigation bar, or off to hide it.",
      initialValue: true,
    }),
  ],
  preview: {
    prepare() {
      return { title: "Books Page" };
    },
  },
});

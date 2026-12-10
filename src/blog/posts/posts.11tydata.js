// Shared settings for every blog post in this folder.
export default {
  layout: "layouts/post.njk",
  permalink: "/blog/{{ page.fileSlug }}/",
  author: "Ryan Ranahan",
  eleventyComputed: {
    // News posts get NewsArticle structured data, the editorial note and a
    // place in /sitemap-news.xml. Any category with "news" in it counts;
    // set "news: true" or "news: false" in a post to override.
    isNews: (d) => (typeof d.news === "boolean" ? d.news : /news/i.test(d.category || "")),
    // The summary doubles as the meta description unless a post sets its own.
    description: (d) => d.description || d.summary,
  },
};

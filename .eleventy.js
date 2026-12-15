const { default: Image, eleventyImageTransformPlugin } = require("@11ty/eleventy-img");
const path = require("path");
const pluginRss = require("@11ty/eleventy-plugin-rss");
const { DateTime } = require("luxon");
const schema = require("@quasibit/eleventy-plugin-schema");
const footnote_plugin = require('markdown-it-footnote');

module.exports = function (eleventyConfig) {
  // RSS related
  eleventyConfig.addPlugin(pluginRss.rssPlugin);
  eleventyConfig.addLiquidFilter("dateToRfc3339", pluginRss.dateToRfc3339);
	eleventyConfig.addLiquidFilter("dateToRfc822", pluginRss.dateToRfc822);

  // JSON-LD schema.org
  eleventyConfig.addPlugin(schema);
  eleventyConfig.addFilter('iso8601', (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: 'utc' }).toISO()
  })

  // Convert to 11ty date format
  eleventyConfig.addFilter('htmlDateString', (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: 'utc' }).toFormat('yyyy-LL-dd')
  })

  // Add footnote handling to md templates
  eleventyConfig.amendLibrary("md", (mdLib) => mdLib.use(footnote_plugin));

  // Check if a url is part of a collection
  eleventyConfig.addFilter("isItemInCollection", function(collection, url) {
    return collection.some(item => item.url === url);
  });

  // File names for generated images: "<slug>-<hash>-<width>w.<format>"
  // The hash changes when the source image changes, so eleventy-img makes a new file.
  const slugify = eleventyConfig.getFilter("slugify");
  const imageFilename = (id, src, width, format) => {
    const { name } = path.parse(src);
    return `${slugify(name)}-${id}-${width}w.${format}`;
  };

  // JSON-LD for the person on the start page (data: sources/_data/person.json).
  // The profile image goes through eleventy-img, the same as all <img> tags.
  eleventyConfig.addAsyncFilter("toPersonJsonLd", async function(person, siteUrl) {
    const absolute = (href) => new URL(href, siteUrl).href;
    const profileImage = await Image(person.image, {
      widths: [800],
      formats: ["webp"],
      outputDir: path.join(eleventyConfig.directories.output, "/"),
      urlPath: "/",
      filenameFormat: imageFilename,
    });
    const organization = (role) => ({
      "@type": "Organization",
      name: role.orgName,
      url: role.href,
    });
    const channels = [...person.channels.active, ...person.channels.inactive];

    return JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${absolute("/")}#person`,
      name: person.name,
      url: absolute("/"),
      image: absolute(profileImage.webp[0].url),
      jobTitle: person.jobTitle,
      worksFor: person.roles.filter(role => role.schema === "worksFor").map(organization),
      memberOf: person.roles.filter(role => role.schema === "memberOf").map(organization),
      sameAs: channels.filter(channel => channel.sameAs).map(channel => channel.href),
      address: person.addresses.map(address => ({
        "@type": "PostalAddress",
        name: address.careOf,
        streetAddress: address.streetAddress,
        postalCode: address.postalCode,
        addressLocality: address.addressLocality,
        addressCountry: address.addressCountry,
      })),
    }, null, 2);
  });

  // Handle images
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
		// output image formats
		formats: ["webp"],

		// output image widths
		widths: ["auto"],

    // keep gif animations
    sharpOptions: {
        animated: true,
      },

    // optional, attributes assigned on <img> nodes override these values
		htmlOptions: {
			imgAttributes: {
				loading: "lazy",
				decoding: "async",
			},
			pictureAttributes: {}
		},

    filenameFormat: imageFilename,
	});

  eleventyConfig.addPassthroughCopy("./sources/robots.txt");
  eleventyConfig.addPassthroughCopy("./sources/.htaccess");
  eleventyConfig.addPassthroughCopy("./sources/.well-known");
  eleventyConfig.addPassthroughCopy("./sources/static/meta");
  eleventyConfig.addPassthroughCopy("./sources/static/images/phneutral_logo_pixel.png");
  eleventyConfig.addPassthroughCopy("./sources/static/webfonts");
  eleventyConfig.addWatchTarget("./deploy/static/css/style.css");
  eleventyConfig.addWatchTarget("./deploy/static/css/style.min.css");
  eleventyConfig.addWatchTarget("./deploy/static/shoelace/index.js");
  eleventyConfig.addWatchTarget("./deploy/static/shoelace/index.min.js");

  return {
    dataTemplateEngine: "njk",

    dir: {
      input: 'sources',
      output: 'deploy',
      data: '_data',
    },
  };
};

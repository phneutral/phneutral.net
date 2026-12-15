const enableBuild = process.env.mode === 'build'

// Ignite writes "};" after nested at-rules. After unnesting, postcss-preset-env
// keeps these semicolons in the output ("};@media ..."). Browsers then drop the
// next rule. This plugin removes the stray semicolons before the unnesting step.
const removeStraySemicolons = () => ({
	postcssPlugin: 'remove-stray-semicolons',
	Once(root) {
		root.walk((node) => {
			delete node.raws.ownSemicolon
		})
	},
})
removeStraySemicolons.postcss = true

module.exports = ({ ctx }) => ({
	map: enableBuild ? false : 'inline',
	plugins: [
		require('postcss-import')(),
		enableBuild && require('postcss-discard-comments')(),
		require('@csstools/postcss-bundler')(),
		removeStraySemicolons(),
		require('postcss-preset-env')({
			stage: 3,
			minimumVendorImplementations: 2,
			autoprefixer: {},
			debug: true,
			features: {
				'color-mix': true,
				'nesting-rules': true,
				'oklab-function': true,
				//'cascade-layers': true,
				'custom-media-queries': true,
			}
		}),
		require('postcss-focus')(),
		require('postcss-sort-media-queries')(),
		enableBuild && require('cssnano')(),
	].filter(Boolean)
})

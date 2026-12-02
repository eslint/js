export default {
	input: "./lib/index.js",
	external: ["estraverse"],
	treeshake: false,
	output: {
		format: "cjs",
		file: "dist/eslint-scope.cjs",
	},
};

module.exports = {
	parser: '@typescript-eslint/parser',
	parserOptions: {
		project: './tsconfig.json',
		tsconfigRootDir: __dirname,
	},
	plugins: ['n8n-nodes-base'],
	extends: ['plugin:n8n-nodes-base/base', 'plugin:n8n-nodes-base/node'],
	rules: {
		'n8n-nodes-base/node-class-description-inputs-wrong-regular-node': 'off',
		'n8n-nodes-base/node-param-description-missing-from-node-name': 'off',
	},
};

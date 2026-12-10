import type { INodeProperties, INodeType, INodeTypeDescription } from 'n8n-workflow';

const CHECKER_OPTIONS = [
	{ name: 'Anchor Texts (Moz)', value: 'anchors' },
	{ name: 'Backlinks (Moz)', value: 'backlinks' },
	{ name: 'Built With (tech stack)', value: 'built_with' },
	{ name: 'DNS Records', value: 'dns' },
	{ name: 'Domain Age (Wayback)', value: 'domain_age' },
	{ name: 'Domain Authority (Moz DA/DR)', value: 'domain_authority' },
	{ name: 'Expiry (WHOIS dates)', value: 'expiry' },
	{ name: 'Hosting / CDN', value: 'hosting' },
	{ name: 'IP Lookup', value: 'ip' },
	{ name: 'Karma Metric (Wayback)', value: 'karma_metric' },
	{ name: 'Page Count (sitemap)', value: 'pages' },
	{ name: 'Redirect Chain', value: 'redirect' },
	{ name: 'Registration Expiry', value: 'registration_expiry' },
	{ name: 'Spam Score (Moz)', value: 'spam_score' },
	{ name: 'Traffic (SimilarWeb/Semrush)', value: 'traffic' },
	{ name: 'WHOIS / RDAP', value: 'whois' },
];

function listParams(sortDefault: string): INodeProperties[] {
	return [
		{
			displayName: 'Page',
			name: 'page',
			type: 'number',
			default: 1,
			description: 'Page number. Constraint: page × page_size ≤ 1000 (API returns 422 beyond that).',
		},
		{
			displayName: 'Page Size',
			name: 'page_size',
			type: 'number',
			default: 20,
			typeOptions: { minValue: 1, maxValue: 100 },
			description: 'Rows per page (1–100).',
		},
		{
			displayName: 'Sort By',
			name: 'sort_by',
			type: 'string',
			default: sortDefault,
			description: 'Table column name, e.g. karmascore, price, moz_da, added_at.',
		},
		{
			displayName: 'Sort Descending',
			name: 'sort_desc',
			type: 'boolean',
			default: true,
			description: 'true = descending (high→low / newest first), false = ascending.',
		},
	];
}

const PAGINATION_SEND = [
	{ type: 'qs' as const, property: 'page' },
	{ type: 'qs' as const, property: 'page_size' },
	{ type: 'qs' as const, property: 'sort_by' },
	{ type: 'qs' as const, property: 'sort_desc' },
];

export class KarmaDomains implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Karma.Domains',
		name: 'karmaDomains',
		icon: 'file:karmaDomains.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description:
			'Search Karma.Domains domain reports, run live SEO checkers, manage batch tasks and webhook subscriptions',
		defaults: { name: 'Karma.Domains' },
		inputs: ['main'],
		outputs: ['main'],
		credentials: [{ name: 'karmaDomainsApi', required: true }],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl}}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Report', value: 'report' },
					{ name: 'Domain Checker', value: 'checker' },
					{ name: 'Task', value: 'task' },
					{ name: 'User', value: 'user' },
					{ name: 'Webhook', value: 'webhook' },
				],
				default: 'report',
			},

			// ---------------- Report ----------------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['report'] } },
				options: [
					{
						name: 'Search',
						value: 'search',
						action: 'Search reports',
						description: 'POST /v1/reports/search — structured filter search across all bases',
						routing: {
							request: { method: 'POST', url: '/v1/reports/search' },
							send: [...PAGINATION_SEND, { type: 'body', property: 'filter' }],
						},
					},
					{
						name: 'Get by Domain',
						value: 'byDomain',
						action: 'Look up reports by exact domain',
						description: 'GET /v1/reports/by-domain?domain=',
						routing: {
							request: { method: 'GET', url: '/v1/reports/by-domain' },
							send: [{ type: 'qs', property: 'domain' }],
						},
					},
					{
						name: 'Get Full Report',
						value: 'getReport',
						action: 'Get a full report',
						description: 'GET /v1/reports/report?report_type=&report_id=',
						routing: {
							request: { method: 'GET', url: '/v1/reports/report' },
							send: [
								{ type: 'qs', property: 'report_type' },
								{ type: 'qs', property: 'report_id' },
							],
						},
					},
					{
						name: 'List Favorites',
						value: 'listFavorites',
						action: 'List favorite reports',
						description: 'GET /v1/reports/favorites',
						routing: {
							request: { method: 'GET', url: '/v1/reports/favorites' },
							send: [...PAGINATION_SEND],
						},
					},
				],
				default: 'search',
			},
			{
				displayName: 'Filter',
				name: 'filter',
				type: 'json',
				default: '{}',
				required: true,
				displayOptions: { show: { resource: ['report'], operation: ['search'] } },
				description:
					'Filter object of POST /v1/reports/search, e.g. {"tlds":"com","moz_da_min":25,"domain_type":["expired"]}',
			},
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['report'], operation: ['byDomain'] } },
				description: 'Exact domain name (percent-encode non-ASCII).',
			},
			{
				displayName: 'Report Type',
				name: 'report_type',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['report'], operation: ['getReport'] } },
				description: 'Report collection/base type, e.g. auctions, expired, backorder, buynow.',
			},
			{
				displayName: 'Report ID',
				name: 'report_id',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['report'], operation: ['getReport'] } },
				description: 'MongoDB document id of the report (from search rows / by-domain matches).',
			},
			...listParams('karmascore').map((p) => ({
				...p,
				displayOptions: {
					show: {
						resource: ['report'],
						operation: ['search', 'listFavorites'],
					},
				},
			})),

			// ---------------- Domain Checker ----------------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['checker'] } },
				options: [
					{
						name: 'Run Checker',
						value: 'run',
						action: 'Run a live domain checker',
						description: 'GET /v1/domains/checker/<checker>?domain= — 1 credit per non-cached call',
						routing: {
							request: {
								method: 'GET',
								url: "={{ '/v1/domains/checker/' + $parameter.checker }}",
							},
							send: [{ type: 'qs', property: 'domain' }],
						},
					},
				],
				default: 'run',
			},
			{
				displayName: 'Checker',
				name: 'checker',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['checker'], operation: ['run'] } },
				options: CHECKER_OPTIONS,
				default: 'whois',
			},
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['checker'] } },
				description: 'Domain (or IP for ip_lookup / hosting_checker) to check.',
			},

			// ---------------- Task ----------------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['task'] } },
				options: [
					{
						name: 'List',
						value: 'list',
						action: 'List tasks',
						routing: {
							request: { method: 'GET', url: '/v1/tasks/' },
							send: [...PAGINATION_SEND],
						},
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a task',
						routing: {
							request: {
								method: 'GET',
								url: "={{ '/v1/tasks/' + $parameter.task_id }}",
							},
						},
					},
					{
						name: 'Create',
						value: 'create',
						action: 'Create a batch task',
						description: 'POST /v1/tasks/ — batch checker/recheck, body: task_desc, task_name, report_type, queries',
						routing: {
							request: { method: 'POST', url: '/v1/tasks/' },
							send: [{ type: 'body', property: 'task' }],
						},
					},
					{
						name: 'Restart',
						value: 'restart',
						action: 'Restart a task',
						routing: {
							request: {
								method: 'POST',
								url: "={{ '/v1/tasks/' + $parameter.task_id + '/restart' }}",
							},
						},
					},
					{
						name: 'Delete',
						value: 'delete',
						action: 'Delete a task',
						routing: {
							request: {
								method: 'DELETE',
								url: "={{ '/v1/tasks/' + $parameter.task_id }}",
							},
						},
					},
				],
				default: 'list',
			},
			{
				displayName: 'Task',
				name: 'task',
				type: 'json',
				default: '{}',
				required: true,
				displayOptions: { show: { resource: ['task'], operation: ['create'] } },
				description:
					'POST /v1/tasks/ body, e.g. {"task_desc":"...","task_name":"...","report_type":"expired","queries":["example.com"]}',
			},
			{
				displayName: 'Task ID',
				name: 'task_id',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['task'], operation: ['get', 'restart', 'delete'] },
				},
			},
			...listParams('added_at').map((p) => ({
				...p,
				displayOptions: { show: { resource: ['task'], operation: ['list'] } },
			})),

			// ---------------- User ----------------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['user'] } },
				options: [
					{
						name: 'Get Profile',
						value: 'getProfile',
						action: 'Get the current user profile',
						routing: {
							request: { method: 'GET', url: '/v1/user' },
						},
					},
					{
						name: 'List Saved Filters',
						value: 'listSavedFilters',
						action: 'List saved search filters',
						routing: {
							request: { method: 'GET', url: '/v1/user/saved-filters' },
						},
					},
				],
				default: 'getProfile',
			},

			// ---------------- Webhook ----------------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['webhook'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Register a webhook subscription',
						description:
							'POST /v1/webhooks/ — returns the whsec_ signing secret once; point url at the n8n trigger webhook URL',
						routing: {
							request: { method: 'POST', url: '/v1/webhooks/' },
							send: [{ type: 'body', property: 'subscription' }],
						},
					},
					{
						name: 'List',
						value: 'list',
						action: 'List webhook subscriptions',
						routing: {
							request: { method: 'GET', url: '/v1/webhooks/' },
						},
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a webhook subscription',
						routing: {
							request: {
								method: 'GET',
								url: "={{ '/v1/webhooks/' + $parameter.subscription_id }}",
							},
						},
					},
					{
						name: 'Delete',
						value: 'delete',
						action: 'Delete a webhook subscription',
						routing: {
							request: {
								method: 'DELETE',
								url: "={{ '/v1/webhooks/' + $parameter.subscription_id }}",
							},
						},
					},
					{
						name: 'Ping',
						value: 'ping',
						action: 'Send a test ping event',
						routing: {
							request: {
								method: 'POST',
								url: "={{ '/v1/webhooks/' + $parameter.subscription_id + '/ping' }}",
							},
						},
					},
				],
				default: 'list',
			},
			{
				displayName: 'Subscription',
				name: 'subscription',
				type: 'json',
				default: '{}',
				required: true,
				displayOptions: { show: { resource: ['webhook'], operation: ['create'] } },
				description:
					'POST /v1/webhooks/ body, e.g. {"url":"https://n8n.../webhook/karma-domains","kind":"reports","events":["auction.price_changed"]}',
			},
			{
				displayName: 'Subscription ID',
				name: 'subscription_id',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: { resource: ['webhook'], operation: ['get', 'delete', 'ping'] },
				},
			},
		],
	};
}

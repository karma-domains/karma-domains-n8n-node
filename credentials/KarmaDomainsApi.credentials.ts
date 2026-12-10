import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class KarmaDomainsApi implements ICredentialType {
	name = 'karmaDomainsApi';

	displayName = 'Karma.Domains API';

	documentationUrl = 'https://api.karma.domains/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Pro API key from Karma.Domains → Profile → Settings. Sent as Authorization: Bearer <api_key>.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.karma.domains',
			description: 'Public API origin. Change only for staging/self-hosted deployments.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/user',
			method: 'GET',
		},
	};
}

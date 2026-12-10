import crypto from 'node:crypto';

import type {
	IWebhookFunctions,
	IWebhookResponseData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

const EVENT_OPTIONS = [
	{ name: 'Auction Bid Count Changed', value: 'auction.bid_count_changed' },
	{ name: 'Auction Ended', value: 'auction.ended' },
	{ name: 'Auction Ending Soon', value: 'auction.ending_soon' },
	{ name: 'Auction Price Changed', value: 'auction.price_changed' },
	{ name: 'Domain Matched Filter', value: 'domain.matched_filter' },
	{ name: 'Report Favorite Changed', value: 'report.favorite_changed' },
	{ name: 'Report Note Changed', value: 'report.note_changed' },
	{ name: 'Report Tags Changed', value: 'report.tags_changed' },
	{ name: 'User Task Completed', value: 'usertask.completed' },
	{ name: 'User Task Created', value: 'usertask.created' },
	{ name: 'Webhook Ping', value: 'webhook.ping' },
];

export class KarmaDomainsTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Karma.Domains Trigger',
		name: 'karmaDomainsTrigger',
		icon: 'file:karmaDomains.svg',
		group: ['trigger'],
		version: 1,
		description: 'Receive Karma.Domains webhook events (Standard Webhooks signed deliveries)',
		defaults: { name: 'Karma.Domains Trigger' },
		inputs: [],
		outputs: ['main'],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'karma-domains',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: EVENT_OPTIONS,
				default: [],
				description: 'Only start the workflow for these event types. Leave empty to receive all events.',
			},
			{
				displayName: 'Verify Signature',
				name: 'verifySignature',
				type: 'boolean',
				default: true,
				description: 'Verify the webhook-signature header (Standard Webhooks, HMAC-SHA256).',
			},
			{
				displayName: 'Signing Secret',
				name: 'secret',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				displayOptions: { show: { verifySignature: [true] } },
				description:
					'whsec_... secret returned once by POST /v1/webhooks when the subscription is created.',
			},
		],
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const headers = req.headers;
		const body = (req.body ?? {}) as Record<string, unknown>;

		const verify = this.getNodeParameter('verifySignature', false) as boolean;
		if (verify) {
			const secret = (this.getNodeParameter('secret', '') as string).trim();
			if (!secret) {
				throw new NodeOperationError(
					this.getNode(),
					'Signing secret is empty — paste the whsec_... value returned by POST /v1/webhooks.',
					{ httpCode: '400' },
				);
			}
			const signature = String(headers['webhook-signature'] ?? '');
			const id = String(headers['webhook-id'] ?? '');
			const timestamp = String(headers['webhook-timestamp'] ?? '');
			const rawBody =
				(typeof (req as unknown as { rawBody?: unknown }).rawBody === 'string' &&
					(req as unknown as { rawBody: string }).rawBody) ||
				JSON.stringify(req.body);
			// Standard Webhooks: v1,<base64 HMAC-SHA256 over "{id}.{timestamp}.{body}">, key = base64-decoded whsec_ payload
			const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
			const expected =
				'v1,' +
				crypto.createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64');
			const givenBuf = Buffer.from(signature);
			const expectedBuf = Buffer.from(expected);
			if (givenBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(givenBuf, expectedBuf)) {
				throw new NodeOperationError(this.getNode(), 'Invalid webhook signature', {
					httpCode: '401',
				});
			}
		}

		const events = this.getNodeParameter('events', []) as string[];
		const eventType = String(body.type ?? '');
		if (events.length > 0 && !events.includes(eventType)) {
			// Acknowledge the delivery (2xx) but do not start the workflow.
			return { noWebhookResponse: true };
		}

		return { workflowData: [[{ json: body }]] };
	}
}

// Local model integration for CSS Agent
// Supports Ollama, LM Studio, and OpenAI-compatible endpoints

import * as vscode from 'vscode';

export interface LocalModelConfig {
	endpoint: string;
	modelName: string;
	type: 'ollama' | 'lmstudio' | 'openai-compatible';
}

export interface LocalModelResponse {
	text: string;
	success: boolean;
	error?: string;
}

/**
 * Send a request to a local LLM (Ollama, LM Studio, etc.)
 */
export async function sendLocalModelRequest(
	prompt: string,
	config: LocalModelConfig,
	token: vscode.CancellationToken
): Promise<AsyncIterable<string>> {
	const controller = new AbortController();
	
	// Handle cancellation
	token.onCancellationRequested(() => {
		controller.abort();
	});

	// Choose API format based on server type
	switch (config.type) {
		case 'ollama':
			return sendOllamaRequest(prompt, config, controller);
		case 'lmstudio':
		case 'openai-compatible':
			return sendOpenAICompatibleRequest(prompt, config, controller);
		default:
			throw new Error(`Unsupported model type: ${config.type}`);
	}
}

/**
 * Send request to Ollama
 */
async function* sendOllamaRequest(
	prompt: string,
	config: LocalModelConfig,
	controller: AbortController
): AsyncIterable<string> {
	const url = `${config.endpoint}/api/generate`;
	
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				model: config.modelName,
				prompt: prompt,
				stream: true,
			}),
			signal: controller.signal,
		});

		if (!response.ok) {
			throw new Error(`Ollama request failed: ${response.statusText}`);
		}

		const reader = response.body?.getReader();
		if (!reader) {
			throw new Error('No response body');
		}

		const decoder = new TextDecoder();
		let buffer = '';

		while (true) {
			const { done, value } = await reader.read();
			
			if (done) {
				break;
			}

			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split('\n');
			buffer = lines.pop() || '';

			for (const line of lines) {
				if (line.trim()) {
					try {
						const json = JSON.parse(line);
						if (json.response) {
							yield json.response;
						}
					} catch (e) {
						console.error('Failed to parse Ollama response:', e);
					}
				}
			}
		}
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			throw new Error('Request cancelled');
		}
		throw error;
	}
}

/**
 * Send request to LM Studio or OpenAI-compatible endpoint
 */
async function* sendOpenAICompatibleRequest(
	prompt: string,
	config: LocalModelConfig,
	controller: AbortController
): AsyncIterable<string> {
	const url = `${config.endpoint}/v1/chat/completions`;
	
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				model: config.modelName,
				messages: [
					{
						role: 'user',
						content: prompt,
					},
				],
				stream: true,
				temperature: 0.7,
				max_tokens: 4096,
			}),
			signal: controller.signal,
		});

		if (!response.ok) {
			throw new Error(`Request failed: ${response.statusText}`);
		}

		const reader = response.body?.getReader();
		if (!reader) {
			throw new Error('No response body');
		}

		const decoder = new TextDecoder();
		let buffer = '';

		while (true) {
			const { done, value } = await reader.read();
			
			if (done) {
				break;
			}

			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split('\n');
			buffer = lines.pop() || '';

			for (const line of lines) {
				if (line.startsWith('data: ')) {
					const data = line.slice(6);
					
					if (data === '[DONE]') {
						continue;
					}

					try {
						const json = JSON.parse(data);
						const content = json.choices?.[0]?.delta?.content;
						if (content) {
							yield content;
						}
					} catch (e) {
						console.error('Failed to parse response:', e);
					}
				}
			}
		}
	} catch (error) {
		if (error instanceof Error && error.name === 'AbortError') {
			throw new Error('Request cancelled');
		}
		throw error;
	}
}

/**
 * Test connection to local model
 */
export async function testLocalModelConnection(config: LocalModelConfig): Promise<boolean> {
	try {
		const testUrl = config.type === 'ollama' 
			? `${config.endpoint}/api/tags`
			: `${config.endpoint}/v1/models`;

		const response = await fetch(testUrl, {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json',
			},
		});

		return response.ok;
	} catch (error) {
		console.error('Local model connection test failed:', error);
		return false;
	}
}

/**
 * Get local model configuration from VS Code settings
 */
export function getLocalModelConfig(): LocalModelConfig {
	const config = vscode.workspace.getConfiguration('cssAgent.localModel');
	
	return {
		endpoint: config.get<string>('endpoint') || 'http://localhost:11434',
		modelName: config.get<string>('name') || 'codellama:13b',
		type: config.get<'ollama' | 'lmstudio' | 'openai-compatible'>('type') || 'ollama',
	};
}

/**
 * Get model provider preference
 */
export function getModelProvider(): 'copilot' | 'local' | 'auto' {
	const config = vscode.workspace.getConfiguration('cssAgent');
	return config.get<'copilot' | 'local' | 'auto'>('modelProvider') || 'auto';
}

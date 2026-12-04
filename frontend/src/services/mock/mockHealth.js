import { validateHealthResponse } from '../responseValidators'

export async function mockGetHealth() {
  return validateHealthResponse({
    status: 'demo',
    app_name: 'EcoSort AI (Frontend Demo Mode)',
    version: '0.1.0',
    integrations: {
      cnn: {
        configured: false,
        status: 'demo_simulated',
        message:
          'Frontend Demo Mode is active. Real backend CNN inference is not called.',
      },
      llm: {
        configured: false,
        status: 'demo_simulated',
        message:
          'Frontend Demo Mode is active. Real backend Gemini assistant is not called.',
      },
    },
  })
}

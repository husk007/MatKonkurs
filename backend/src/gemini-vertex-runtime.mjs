// Server-only Vertex AI ADC wiring. Explicit opt-in: enabling Vertex may incur billing.
// No deployable Cloud Function export; installation/configuration is a manual gate.
import {GoogleGenAI} from '@google/genai';
import {createGeminiModelPorts} from './gemini-model-ports.mjs';
import {createFirebaseGenerationRuntime} from './firebase-runtime.mjs';

export function createVertexGeminiGenerationRuntime({project, location, maxJobsPerHour = 8} = {}) {
  if (typeof project !== 'string' || !/^[a-z][a-z0-9-]{4,62}$/.test(project) ||
      typeof location !== 'string' || !/^[a-z][a-z0-9-]{1,62}$/.test(location)) {
    throw new TypeError('Explicit trusted Vertex project and location are required');
  }
  const ai = new GoogleGenAI({vertexai: true, project, location});
  const {planner, writer, verifier} = createGeminiModelPorts({ai});
  return createFirebaseGenerationRuntime({planner, writer, verifier, maxJobsPerHour});
}

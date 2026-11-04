/** TypeScript projection of the versioned v1 wire contract.
 * Runtime validation is still authoritative in generator-protocol.mjs.
 */
export type GeneratorRequestV1 = Readonly<{
  schemaVersion: '1.0';
  requestId: string;
  contestId: string;
  editionId: string | null;
  grade: number;
  category: string | null;
  stage: string | null;
  mode: string;
  difficulty: 'mixed' | 1 | 2 | 3 | 4 | 5;
  profileVersion: string;
  executionMode: 'online' | 'offline';
}>;

export type PublicQuestionV1 = Readonly<{
  id: string;
  number: number;
  formatId: 'single_choice' | 'multiple_choice' | 'true_false_statements' | 'numeric' | 'short_text' | 'open_reasoning';
  prompt: string;
  options: readonly Readonly<{ id: string; text: string }>[];
  statements: readonly Readonly<{ id: string; text: string }>[];
  points: number;
  difficulty: number;
  skill: string;
  subskills: readonly string[];
  visual: Readonly<Record<string, unknown>> | null;
}>;

export type PublicTestV1 = Readonly<{
  schemaVersion: '1.0';
  testId: string;
  contestId: string;
  editionId: string | null;
  grade: number;
  category: string | null;
  stage: string | null;
  mode: string;
  title: string;
  durationMinutes: number | null;
  scoringModel: string;
  profileVersion: string;
  generatorVersion: string;
  startPoints: number;
  maxPoints: number;
  generatedAt: string;
  instructions: readonly string[];
  questions: readonly PublicQuestionV1[];
  isDemoOffline: boolean;
}>;

export type GeneratorErrorCodeV1 =
  | 'INVALID_REQUEST' | 'UNAUTHENTICATED' | 'PERMISSION_DENIED'
  | 'PROFILE_NOT_FOUND' | 'PROFILE_UNSUPPORTED' | 'REQUEST_CONFLICT'
  | 'RATE_LIMITED' | 'TEMPORARILY_UNAVAILABLE' | 'GENERATION_FAILED' | 'OFFLINE_ONLY';
export type GeneratorResponseV1 =
  | Readonly<{ schemaVersion: '1.0'; requestId: string; status: 'ok'; origin: 'backend' | 'offline'; publicTest: PublicTestV1 }>
  | Readonly<{ schemaVersion: '1.0'; requestId: string; status: 'error'; error: Readonly<{
    code: GeneratorErrorCodeV1; message: string; retryable: boolean; retryAfterSeconds: number | null;
  }> }>;

export declare const GENERATOR_SCHEMA_VERSION: '1.0';
export declare function assertGeneratorRequest(payload: unknown): GeneratorRequestV1;
export declare function canonicalGeneratorRequest(payload: unknown): string;
export declare function assertGeneratorResponse(request: GeneratorRequestV1, response: unknown): GeneratorResponseV1;
export declare function isForbiddenGeneratorField(key: unknown): boolean;

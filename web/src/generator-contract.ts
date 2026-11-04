import { assertGeneratorRequest, assertGeneratorResponse } from '../../shared/generator-protocol.mjs';
import type { GeneratorRequestV1, GeneratorResponseV1 } from '../../shared/generator-protocol.mjs';

/** Only a public projection of the currently selected WWW contest profile. */
export type WebContestProfile = Readonly<{
  contestId: string;
  editionId?: string | null;
  grade: number;
  category?: string | null;
  stage?: string | null;
  profileVersion: string;
}>;

export type WebPracticeExam = Readonly<{
  profile: WebContestProfile;
  mode: string;
  difficulty?: GeneratorRequestV1['difficulty'];
}>;

/** Prepare a wire request without exposing questions, answers, pupil IDs or source documents.
 * This does NOT invoke the backend or turn client-generated practice into a trusted test.
 */
export function prepareWebGeneratorRequest(exam: WebPracticeExam, requestId: string): GeneratorRequestV1 {
  const profile = exam?.profile;
  const request: GeneratorRequestV1 = {
    schemaVersion: '1.0',
    requestId,
    contestId: profile?.contestId,
    editionId: profile?.editionId ?? null,
    grade: profile?.grade,
    category: profile?.category ?? null,
    stage: profile?.stage ?? null,
    mode: exam?.mode,
    difficulty: exam?.difficulty ?? 'mixed',
    profileVersion: profile?.profileVersion,
    executionMode: 'online'
  };
  return assertGeneratorRequest(request);
}

/** Validate server responses against the initiating request before using any publicTest.
 * Shared guards enforce request correlation, origin and nested answer-key isolation.
 */
export function acceptWebGeneratorResponse(request: unknown, response: unknown): GeneratorResponseV1 {
  return assertGeneratorResponse(assertGeneratorRequest(request), response);
}

/** Dormant transport boundary: caller must supply a verified Auth/App Check Callable.
 * No production route invokes this function while WP-07 remains MANUAL.
 * Session checks prevent delivery after an account/profile switch.
 */
export async function invokeWebGenerator(request: unknown,
  callable: (request: GeneratorRequestV1) => Promise<unknown>, isCurrent: () => boolean): Promise<GeneratorResponseV1> {
  const checkedRequest = assertGeneratorRequest(request);
  if (checkedRequest.executionMode !== 'online' ||
      typeof callable !== 'function' || typeof isCurrent !== 'function') {
    throw new TypeError('Invalid web generator transport');
  }
  if (!isCurrent()) throw new Error('Generator session changed');
  const response = await callable(checkedRequest);
  if (!isCurrent()) throw new Error('Generator session changed');
  const validated = assertGeneratorResponse(checkedRequest, response);
  if (!isCurrent()) throw new Error('Generator session changed');
  return validated;
}

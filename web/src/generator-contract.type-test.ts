/** Compile-time contract checks; `npm run typecheck` must reject any invalid assertion. */
import type { GeneratorRequestV1, GeneratorResponseV1 } from '../../shared/generator-protocol.mjs';
import { prepareWebGeneratorRequest, acceptWebGeneratorResponse } from './generator-contract';

const valid: GeneratorRequestV1 = prepareWebGeneratorRequest({
  mode: 'practice', profile: { contestId: 'kangur', grade: 3, profileVersion: 'kangur-2026-v1' }
}, 'valid_request_id_123');
const checked: GeneratorResponseV1 = acceptWebGeneratorResponse(valid, {});
if (checked.status === 'ok') {
  const prompt: string = checked.publicTest.questions[0]?.prompt ?? '';
  void prompt;
  // @ts-expect-error: PublicTest must not expose an answer key.
  void checked.publicTest.privateAnswerKey;
} else {
  const code: string = checked.error.code;
  void code;
  // @ts-expect-error: an error response cannot contain a test.
  void checked.publicTest;
}
// @ts-expect-error: the public request cannot include student identifiers.
const injected: GeneratorRequestV1 = { ...valid, studentId: 'child' };
void injected;
// @ts-expect-error: the wire execution mode cannot be arbitrary.
const badMode: GeneratorRequestV1 = { ...valid, executionMode: 'client' };
void badMode;

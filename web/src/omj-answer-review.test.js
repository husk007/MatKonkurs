import test from 'node:test';
import assert from 'node:assert/strict';
import {combineReview} from './answer-review.js';
const v=(answerCorrect,reasoning)=>({answerCorrect,keyValid:true,reasoning,confidence:.99,feedback:'Ocena testowa.'});
test('OMJ open practice uses source-shaped 3-1-0 scale',()=>{
 assert.equal(combineReview('open_reasoning',3,v(true,'correct'),v(true,'correct'),'omj_open').points,3);
 assert.equal(combineReview('open_reasoning',3,v(false,'partial'),v(false,'partial'),'omj_open').points,1);
 assert.equal(combineReview('open_reasoning',3,v(true,'missing'),v(true,'missing'),'omj_open').points,0);
});

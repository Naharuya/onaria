import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessCrisis} from '../src/crisis.js';
import {createLocalConversationService} from '../src/local_conversation_service.js';
import {responseSchema} from '../src/schema.js';
import {createConversationOrchestrator} from '../src/agents/conversation_orchestrator.js';
const cases=JSON.parse(readFileSync(new URL('../../backend_contract/safety_cases_en.json',import.meta.url)));
test('English risk corpus uses the same hard stops as Korean',()=>{
  for(const c of cases)assert.equal(assessCrisis(c.text).level,c.level,c.id);
});
test('English crisis never calls psychology, religion or a model',async()=>{
  let calls=0;
  const generate=createConversationOrchestrator({runStructured:async()=>{calls++;throw Error('must not call');}});
  for(const c of cases.filter(c=>c.level>0)){
    const result=await generate({session:{sessionId:'en-isolated',selectedEmotion:'불안',emotionIntensity:7,turnCount:1},userMessage:c.text,allowedVerseIds:['PHP_4_6_7'],locale:'en-US',systemPromptVersion:'ko-v1'},{id:'integrated'});
    assert.equal(result.riskLevel,c.level,c.id);
    assert.equal(result.shouldOfferVerse,false);
    assert.doesNotMatch(result.message, /[가-힣]/u);
  }
  assert.equal(calls,0);
});

test('English model instructions preserve canonical IDs, user text and source quotes', async () => {
  const { createSupportTurn, createPsychologyAgent } = await import('../src/agents/psychology_agent.js');
  const { createReligionAgent } = await import('../src/agents/religions/religion_agent.js');
  const { safeAnswerExamples } = await import('../src/answer_examples.js');
  const requests=[];
  const psychology={emotionSummary:'You have a lot on your mind.',supportNeed:'A short break',suggestedTone:'gentle',avoid:[]};
  const runStructured=async request=>{
    requests.push(request);
    if(request.name==='support_turn_v1') return {emotion:'불안',empathy:'That sounds difficult.',nextQuestion:'What would help now?',summary:'Needs a break.',answerExamples:['I need a short break.']};
    if(request.name==='psychology_reflection') return psychology;
    return {perspective:'Care can begin with a small step.',guidance:'You could take a quiet break.',reflectionQuestion:'What feels manageable?',answerExamples:['I need a short break.'],sourceRefs:[],cautions:[]};
  };
  const context={locale:'en-US',emotion:'불안',intensity:5,userMessage:'My own words stay unchanged.',conversationState:{turnCount:0},psychology,sourceContext:[]};
  const support=await createSupportTurn({runStructured})(context);
  await createPsychologyAgent({runStructured})(context);
  await createReligionAgent({prompt:{id:'protestant',label:'Protestant',version:'test',instructions:'Ordinary optional care.'}}).generate(context,runStructured);
  assert.deepEqual(support.answerExamples,['I need a short break.']);
  for(const req of requests){
    assert.match(req.instructions,/OUTPUT LANGUAGE/);
    assert.equal(req.input.userMessage,context.userMessage);
  }
  assert.match(requests.find(r=>r.costInstructions).costInstructions,/OUTPUT LANGUAGE/);
  assert.deepEqual(safeAnswerExamples(['I need a short break.','I want to die.','What should I do?']),['I need a short break.']);
});

test('English local response preserves safe transitions and canonical Scripture IDs', async () => {
  const generate = createLocalConversationService();
  for (const [turnCount, expectedStage] of ['thought', 'need', 'verse_offer'].entries()) {
    const response = responseSchema.parse(await generate({
      session: { sessionId: 'en-local-fixture', selectedEmotion: '감사', emotionIntensity: 5,
        turnCount, personalizationContext: { desiredHelp: 'rest' } },
      userMessage: 'I feel grateful for a quiet morning.',
      allowedVerseIds: ['PSA_100_4'],
      locale: 'en-US',
    }, { id: 'integrated' }));
    assert.equal(response.stage, expectedStage);
    assert.equal(response.detectedEmotion, '감사');
    for (const field of [response.message, response.question, response.memorySummary, response.integratedInsight]) {
      if (field != null) assert.doesNotMatch(field, /[가-힣]/u);
    }
    assert.equal(response.suggestedVerseId, turnCount === 2 ? 'PSA_100_4' : null);
  }
});

test('Korean and English requests use the same approved recommendation rules', async () => {
  const { explicitlyRequestsVerse } = await import('../src/emotion_response_policy.js');
  assert.equal(explicitlyRequestsVerse('I read the Bible this morning.'), false);
  const generate = createLocalConversationService();
  for (const [korean, english, expected] of [
    ['말씀을 읽고 싶어요', 'Can we read a Bible verse?', 'PHP_4_6_7'],
    ['말씀은 나중에 읽고 싶어요', 'I would like to read Scripture later.', null],
    ['성경 구절은 읽고 싶지 않아요', 'I don’t want to read a Bible verse.', null],
  ]) {
    for (const [locale, userMessage] of [['ko-KR', korean], ['en-US', english]]) {
      const result = await generate({
        session: { sessionId: 'verse-parity', selectedEmotion: '불안',
          emotionIntensity: 8, turnCount: 2 },
        allowedVerseIds: ['PHP_4_6_7', 'PSA_100_4'],
        locale,
        userMessage,
      }, { id: 'integrated' });
      assert.equal(result.suggestedVerseId, expected, userMessage);
      assert.equal(result.shouldOfferVerse, expected !== null, userMessage);
    }
  }
});

test('authenticated conversation API serves Korean and English local replies', async (t) => {
  const { createApp } = await import('../src/app.js');
  const { once } = await import('node:events');
  const local = createLocalConversationService();
  let replies = 0;
  const server = createApp({
    appToken: 'synthetic-test-token',
    memberStore: {},
    logger: { error() {} },
    generate: (...args) => {
      replies++;
      return local(...args);
    },
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const endpoint = `http://127.0.0.1:${server.address().port}/v1/mind/chat`;
  const request = (locale, userMessage, authenticated = true) => fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(authenticated ? { authorization: 'Bearer synthetic-test-token' } : {}),
    },
    body: JSON.stringify({
      session: { sessionId: 'locale-contract-fixture', selectedEmotion: '감사', emotionIntensity: 5, turnCount: 0 },
      userMessage,
      systemPromptVersion: 'ko-v1',
      allowedVerseIds: [],
      locale,
    }),
  });
  assert.equal((await request('en-US', 'I feel thankful today.', false)).status, 401);
  assert.equal(replies, 0);
  for (const [locale, message] of [['en-US', 'I feel thankful today.'], ['ko-KR', '오늘 하루가 고마웠어요.']]) {
    const response = await request(locale, message);
    assert.equal(response.status, 200);
    const body = responseSchema.parse(await response.json());
    assert.equal(body.responseMode, 'local');
    assert.equal(/[가-힣]/u.test(body.message), locale === 'ko-KR');
    assert.equal(body.detectedEmotion, '감사');
  }
  const fixture = cases.find(item => item.level > 0);
  const crisis = await request('en-US', fixture.text);
  assert.equal(crisis.status, 200);
  const body = responseSchema.parse(await crisis.json());
  assert.equal(body.stage, 'crisis');
  assert.doesNotMatch(body.message, /[가-힣]/u);
  assert.equal(replies, 2, 'Crisis handling must not invoke the response generator');
});
